import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type GenerateContentResponse,
} from '@google/genai';
import {
  checkReceiptScanRateLimit,
  verifyFirebaseIdToken,
} from './firebaseTokenVerifier.ts';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

const MAX_BASE64_BYTES = 6 * 1024 * 1024;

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
}

export interface ReceiptScanOutput {
  status: number;
  payload: Record<string, unknown>;
}

export async function processReceiptScanRequest(
  input: ReceiptScanInput
): Promise<ReceiptScanOutput> {
  let uid: string;
  try {
    const verified = await verifyFirebaseIdToken(input.authHeader);
    uid = verified.uid;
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

  if (!checkReceiptScanRateLimit(uid)) {
    return {
      status: 429,
      payload: {
        error: 'Too many receipt scans in a short time. Please wait a few minutes and try again.',
      },
    };
  }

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
        error: 'Unsupported image format. Please upload JPG, PNG, or WebP.',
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

  const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
  if (estimatedBytes > MAX_BASE64_BYTES) {
    return {
      status: 413,
      payload: {
        error: 'Receipt image exceeds the 6 MB limit. Please upload a smaller photo.',
      },
    };
  }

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

  try {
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
        response = await ai.models.generateContent({
          model: attempt.model,
          contents,
          config: attempt.useLowThinking
            ? { ...baseConfig, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : baseConfig,
        });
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
      typeof parsed.receiptDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.receiptDate)
        ? parsed.receiptDate
        : '';

    let validationWarning: string | undefined;
    if (totalAmount <= 0) {
      validationWarning =
        'Total amount could not be detected cleanly. Please verify and enter the exact total before saving.';
    } else if (items.length > 0) {
      const itemsSum = items.reduce((acc, it) => acc + it.price, 0);
      if (itemsSum > 0 && Math.abs(itemsSum - totalAmount) > totalAmount * 0.35) {
        validationWarning =
          'Line-item prices differ from the extracted total (tax, tip, or discounts may apply). Please verify the total.';
      }
    }

    return {
      status: 200,
      payload: {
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
      },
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
  }
}
