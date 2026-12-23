import type { IncomingMessage, ServerResponse } from 'node:http';
import { processReceiptScanRequest } from '../../server/receiptScanHandler.ts';
import { extractClientIp } from '../../server/receiptQuota.ts';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

const MAX_RAW_BODY_BYTES = 8 * 1024 * 1024;

async function readJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return JSON.parse(req.body);
    }
    return req.body;
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_RAW_BODY_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return null;
  return JSON.parse(raw);
}

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (contentType && !contentType.includes('application/json')) {
    res.statusCode = 415;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Expected application/json request body.' }));
    return;
  }

  let body: unknown;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const isTooLarge = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE';
    res.statusCode = isTooLarge ? 413 : 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: isTooLarge ? 'Request payload exceeds 8 MB limit.' : 'Invalid JSON payload.',
      })
    );
    return;
  }

  const clientIp = extractClientIp(req.headers, req.socket?.remoteAddress);
  const result = await processReceiptScanRequest({
    authHeader: req.headers.authorization,
    body,
    clientIp,
  });

  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      res.setHeader(k, v);
    }
  }

  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(result.payload));
}
