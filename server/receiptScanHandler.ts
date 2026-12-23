import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type GenerateContentResponse,
} from '@google/genai';
import { verifyFirebaseIdToken } from './firebaseTokenVerifier.ts';
import {
  acquireUserScanLock,
  checkPreAuthIpRateLimit,
  computeReceiptHash,
  consumeReceiptScanQuota,
  getCachedReceiptResult,
  releaseUserScanLock,
  setCachedReceiptResult,
} from './receiptQuota.ts';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`ETIMEDOUT: ${label} exceeded ${timeoutMs}ms`));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function getErrorStatus(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null) {
    if ('status' in error && typeof (error as { status?: unknown }).status === 'number') {
      return (error as { status: number }).status;
    }
    if ('code' in error && typeof (error as { code?: unknown }).code === 'number') {
      return (error as { code: number }).code;
    }
  }
  return undefined;
}

function isTransientGeminiError(error: unknown): boolean {
  const status = getErrorStatus(error);
  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const message = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    message.includes('503') ||
    message.includes('unavailable') ||
    message.includes('high demand') ||
    message.includes('overloaded') ||
    message.includes('temporarily') ||
    message.includes('internal') ||
    message.includes('econnreset') ||
    message.includes('etimedout') ||
    message.includes('timeout') ||
    message.includes('fetch failed')
  );
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const HEIC_BRANDS = new Set([
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
]);

const ALLOWED_CATEGORIES = new Set([
  'Groceries',
  'Dining',
  'Utilities',
  'Rent',
  'Transport',
  'Supplies',
  'Entertainment',
  'Healthcare',
  'Other',
]);

// ~3.2 MB decoded binary keeps base64 JSON safely under Vercel's ~4.5 MB serverless body cap
const MAX_DECODED_BYTES = Math.floor(3.2 * 1024 * 1024);
const MODEL_ATTEMPT_TIMEOUT_MS = 4500;

function matchesImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  if (mimeType === 'image/heic' || mimeType === 'image/heif') {
    const boxType = buffer.subarray(4, 8).toString('ascii');
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    return boxType === 'ftyp' && HEIC_BRANDS.has(brand);
  }

  return false;
}

function isValidReceiptDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface ReceiptScanInput {
  authHeader: string | undefined;
  body: unknown;
  clientIp?: string;
}

export interface ReceiptScanOutput {
  status: number;
  payload: Record<string, unknown>;
  headers?: Record<string, string>;
}

export async function processReceiptScanRequest(
  input: ReceiptScanInput
): Promise<ReceiptScanOutput> {
  const clientIp = (input.clientIp || 'unknown').slice(0, 64);

  // Layer 1: Pre-auth IP rate limit prevents unauthenticated bot floods and cert-fetch amplification
  const preAuthCheck = checkPreAuthIpRateLimit(clientIp);
  if (!preAuthCheck.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(preAuthCheck.retryAfterSec) },
      payload: {
        error: 'Too many requests from this network. Please wait a few minutes and try again.',
      },
    };
  }

  let uid: string;
  let emailVerified: boolean;
  try {
    const verified = await verifyFirebaseIdToken(input.authHeader);
    uid = verified.uid;
    emailVerified = verified.emailVerified;
  } catch (err) {
    const code = err instanceof Error ? err.message : 'UNAUTHORIZED';
    if (code === 'FIREBASE_PROJECT_ID_MISSING') {
      return {
        status: 503,
        payload: {
          error: 'Authentication service is temporarily unavailable. Please try again later.',
        },
      };
    }
    return {
      status: 401,
      payload: { error: 'Authentication required. Please sign in to scan receipts.' },
    };
  }

  if (process.env.RECEIPT_SCAN_REQUIRE_VERIFIED_EMAIL === 'true' && !emailVerified) {
    return {
      status: 403,
      payload: {
        error: 'Please verify your email address before using AI receipt scanning.',
      },
    };
  }

  // Layer 2: Validate payload & image magic bytes BEFORE consuming user/global scan quota
  const body = input.body as { imageBase64?: unknown; mimeType?: unknown } | null;

  if (typeof body?.imageBase64 !== 'string' || typeof body?.mimeType !== 'string') {
    return {
      status: 400,
      payload: {
        error: 'Invalid request payload. Expected imageBase64 and mimeType.',
      },
    };
  }

  const mimeType = body.mimeType.trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      status: 400,
      payload: {
        error: 'Unsupported image format. Please upload JPG, PNG, WebP, or HEIC/HEIF.',
      },
    };
  }

  const cleanBase64 = body.imageBase64.replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    return {
      status: 400,
      payload: {
        error: 'Invalid image encoding provided.',
      },
    };
  }

  const imageBuffer = Buffer.from(cleanBase64, 'base64');
  if (imageBuffer.length > MAX_DECODED_BYTES) {
    return {
      status: 413,
      payload: {
        error: 'Receipt image is too large to process. Please upload a smaller or cropped photo.',
      },
    };
  }

  if (!matchesImageMagicBytes(imageBuffer, mimeType)) {
    return {
      status: 400,
      payload: {
        error:
          'The uploaded file does not match a valid image format. Please choose a JPG, PNG, WebP, or HEIC photo.',
      },
    };
  }

  // Layer 3: Serve identical recently scanned photo for this user without calling Gemini again
  const receiptCacheKey = computeReceiptHash(uid, imageBuffer);
  const cachedPayload = getCachedReceiptResult(receiptCacheKey);
  if (cachedPayload) {
    return {
      status: 200,
      headers: { 'X-Receipt-Cache': 'HIT' },
      payload: cachedPayload,
    };
  }

  // Layer 4: Ensure Gemini client is available before burning quota
  let ai: GoogleGenAI;
  try {
    ai = getGeminiClient();
  } catch {
    return {
      status: 503,
      payload: {
        error: 'Receipt scanning is temporarily unavailable. Please enter the expense details manually.',
      },
    };
  }

  // Layer 5: Prevent parallel double-submit race per user
  if (!acquireUserScanLock(uid)) {
    return {
      status: 429,
      headers: { 'Retry-After': '5' },
      payload: {
        error: 'A receipt scan is already in progress. Please wait for it to finish.',
      },
    };
  }

  try {
    // Layer 6: Enforce cooldown, per-user (stricter if unverified), per-IP, and global API-key caps
    const quota = await consumeReceiptScanQuota({
      uid,
      ip: clientIp,
      emailVerified,
    });
    if (!quota.allowed) {
      return {
        status: 429,
        headers: { 'Retry-After': String(quota.retryAfterSec) },
        payload: { error: quota.message },
      };
    }

    const rateHeaders: Record<string, string> = {
      'X-RateLimit-Remaining-Daily': String(quota.remainingDaily),
      'X-RateLimit-Limit-Daily': String(quota.dailyLimit),
    };
    const prompt = [
      'Analyze this receipt or invoice image carefully.',
      'Extract only information clearly visible on the receipt.',
      'Do NOT invent or guess missing fields: if a value is not clearly readable, return an empty string (or 0 for numbers).',
      'If the image is not a receipt or is too blurry/unreadable to extract an expense, set isReadableReceipt to false and explain why in unreadableReason.',
      'For receiptDate, return YYYY-MM-DD if visible, otherwise empty string.',
      'For currency, return a 3-letter ISO code if shown or unambiguous (e.g. PKR, USD, EUR, GBP, AED, SAR), otherwise empty string.',
      'For suggestedCategory, pick one of: Groceries, Dining, Utilities, Rent, Transport, Supplies, Entertainment, Healthcare, Other.',
    ].join(' ');

    const baseConfig = {
      systemInstruction:
        'You are a high-precision financial receipt extraction assistant. Never fabricate amounts, dates, or merchant names. Return strict JSON matching the schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isReadableReceipt: {
            type: Type.BOOLEAN,
            description: 'Whether the image is a legible receipt or invoice.',
          },
          unreadableReason: {
            type: Type.STRING,
            description: 'Reason if the receipt cannot be read.',
          },
          merchantName: {
            type: Type.STRING,
            description: 'Merchant or store name printed on the receipt.',
          },
          receiptDate: {
            type: Type.STRING,
            description: 'Date on the receipt in YYYY-MM-DD format, or empty string.',
          },
          totalAmount: {
            type: Type.NUMBER,
            description: 'Final total amount paid on the receipt, or 0 if illegible.',
          },
          currency: {
            type: Type.STRING,
            description: 'ISO currency code if visible, else empty string.',
          },
          suggestedCategory: {
            type: Type.STRING,
            description: 'Best matching expense category.',
          },
          items: {
            type: Type.ARRAY,
            description: 'Individual line items visible on the receipt.',
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                price: { type: Type.NUMBER },
              },
            },
          },
        },
      },
    };

    const contents = {
      parts: [
        {
          inlineData: {
            mimeType,
            data: cleanBase64,
          },
        },
        { text: prompt },
      ],
    };

    const attempts: Array<{ model: string; useLowThinking: boolean; delayMs: number }> = [
      { model: 'gemini-4-hydrogen', useLowThinking: true, delayMs: 0 },
      { model: 'gemini-3.1-flash-lite', useLowThinking: false, delayMs: 250 },
    ];

    let response: GenerateContentResponse | null = null;
    let lastError: unknown = null;

    for (const attempt of attempts) {
      if (attempt.delayMs > 0) {
        await sleep(attempt.delayMs);
      }
      try {
        response = await withTimeout(
          ai.models.generateContent({
            model: attempt.model,
            contents,
            config: attempt.useLowThinking
              ? { ...baseConfig, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : baseConfig,
          }),
          MODEL_ATTEMPT_TIMEOUT_MS,
          attempt.model
        );
        break;
      } catch (err) {
        lastError = err;
        if (!isTransientGeminiError(err)) {
          throw err;
        }
      }
    }

    if (!response) {
      throw lastError ?? new Error('UNAVAILABLE');
    }

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return {
        status: 502,
        payload: {
          error: 'AI returned an empty response. Please try another receipt photo.',
        },
      };
    }

    let parsed: {
      isReadableReceipt?: boolean;
      unreadableReason?: string;
      merchantName?: string;
      receiptDate?: string;
      totalAmount?: number;
      currency?: string;
      suggestedCategory?: string;
      items?: { name?: string; quantity?: number; price?: number }[];
    };

    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        status: 502,
        payload: {
          error: 'Unable to parse structured receipt output. Please retry or enter manually.',
        },
      };
    }

    if (!parsed.isReadableReceipt) {
      return {
        status: 422,
        payload: {
          error:
            parsed.unreadableReason?.trim() ||
            'The uploaded image could not be read as a receipt. Please upload a clearer photo.',
        },
      };
    }

    const totalAmount =
      typeof parsed.totalAmount === 'number' &&
      Number.isFinite(parsed.totalAmount) &&
      parsed.totalAmount > 0
        ? Math.round(parsed.totalAmount * 100) / 100
        : 0;

    const items = Array.isArray(parsed.items)
      ? parsed.items
          .filter((item) => item && typeof item.name === 'string' && item.name.trim().length > 0)
          .slice(0, 50)
          .map((item) => ({
            name: String(item.name).trim().slice(0, 120),
            quantity:
              typeof item.quantity === 'number' && Number.isFinite(item.quantity) && item.quantity > 0
                ? item.quantity
                : 1,
            price:
              typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0
                ? Math.round(item.price * 100) / 100
                : 0,
          }))
      : [];

    const suggestedCategory =
      typeof parsed.suggestedCategory === 'string' &&
      ALLOWED_CATEGORIES.has(parsed.suggestedCategory)
        ? parsed.suggestedCategory
        : 'Other';

    const receiptDate =
      typeof parsed.receiptDate === 'string' && isValidReceiptDate(parsed.receiptDate.trim())
        ? parsed.receiptDate.trim()
        : '';

    let validationWarning: string | undefined;
    if (totalAmount <= 0) {
      validationWarning =
        'Total amount could not be detected cleanly. Please verify and enter the exact total before saving.';
    } else if (items.length > 0) {
      const lineTotalSum = items.reduce((acc, it) => acc + it.price, 0);
      const unitTimesQtySum = items.reduce((acc, it) => acc + it.price * it.quantity, 0);
      const closestDiff = Math.min(
        Math.abs(lineTotalSum - totalAmount),
        Math.abs(unitTimesQtySum - totalAmount)
      );
      if ((lineTotalSum > 0 || unitTimesQtySum > 0) && closestDiff > totalAmount * 0.35) {
        validationWarning =
          'Line-item prices differ from the extracted total (tax, tip, or discounts may apply). Please verify the total.';
      }
    }

    const responsePayload: Record<string, unknown> = {
      isReadableReceipt: true,
      unreadableReason: '',
      merchantName:
        typeof parsed.merchantName === 'string' ? parsed.merchantName.trim().slice(0, 160) : '',
      receiptDate,
      totalAmount,
      currency:
        typeof parsed.currency === 'string'
          ? parsed.currency.trim().toUpperCase().slice(0, 10)
          : '',
      suggestedCategory,
      items,
      validationWarning,
    };

    // Cache valid receipt result so accidental re-scans do not consume Gemini quota
    setCachedReceiptResult(receiptCacheKey, responsePayload);

    return {
      status: 200,
      headers: rateHeaders,
      payload: responsePayload,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error';
    console.error('Receipt scan failed:', message);

    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      return {
        status: 403,
        payload: {
          error: 'Receipt scanning is temporarily unavailable. Please enter the expense details manually.',
        },
      };
    }
    if (message.includes('RESOURCE_EXHAUSTED')) {
      return {
        status: 429,
        headers: { 'Retry-After': '60' },
        payload: {
          error: 'AI quota temporarily exceeded. Please try again later or enter the expense manually.',
        },
      };
    }
    if (isTransientGeminiError(error)) {
      return {
        status: 503,
        payload: {
          error:
            'The receipt scanner is experiencing temporary high demand. Please wait a moment and try again, or enter the expense manually.',
        },
      };
    }

    return {
      status: 500,
      payload: {
        error: 'Failed to analyze receipt image. Please try again or enter the expense manually.',
      },
    };
  } finally {
    releaseUserScanLock(uid);
  }
}
