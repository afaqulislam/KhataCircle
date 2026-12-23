import crypto from 'node:crypto';

export interface QuotaConfig {
  cooldownMs: number;
  preAuthIpWindowMs: number;
  preAuthIpMax: number;
  userHourMax: number;
  userDayMax: number;
  unverifiedUserHourMax: number;
  unverifiedUserDayMax: number;
  ipHourMax: number;
  ipDayMax: number;
  globalHourMax: number;
  globalDayMax: number;
  cacheTtlMs: number;
  cacheMaxEntries: number;
}

function readPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getQuotaConfig(): QuotaConfig {
  const cooldownSec = readPositiveIntEnv('RECEIPT_SCAN_COOLDOWN_SEC', 10);
  return {
    cooldownMs: cooldownSec * 1000,
    preAuthIpWindowMs: 10 * 60 * 1000,
    preAuthIpMax: readPositiveIntEnv('RECEIPT_SCAN_PREAUTH_IP_MAX', 30),
    userHourMax: readPositiveIntEnv('RECEIPT_SCAN_MAX_PER_USER_HOUR', 6),
    userDayMax: readPositiveIntEnv('RECEIPT_SCAN_MAX_PER_USER_DAY', 15),
    unverifiedUserHourMax: readPositiveIntEnv('RECEIPT_SCAN_MAX_UNVERIFIED_HOUR', 2),
    unverifiedUserDayMax: readPositiveIntEnv('RECEIPT_SCAN_MAX_UNVERIFIED_DAY', 3),
    ipHourMax: readPositiveIntEnv('RECEIPT_SCAN_MAX_PER_IP_HOUR', 15),
    ipDayMax: readPositiveIntEnv('RECEIPT_SCAN_MAX_PER_IP_DAY', 40),
    globalHourMax: readPositiveIntEnv('RECEIPT_SCAN_MAX_GLOBAL_HOUR', 60),
    globalDayMax: readPositiveIntEnv('RECEIPT_SCAN_MAX_GLOBAL_DAY', 200),
    cacheTtlMs: 60 * 60 * 1000,
    cacheMaxEntries: 200,
  };
}

export type QuotaDecision =
  | {
      allowed: true;
      remainingDaily: number;
      dailyLimit: number;
      source: 'memory' | 'redis';
    }
  | {
      allowed: false;
      reason: 'cooldown' | 'concurrent' | 'user_hour' | 'user_day' | 'ip_hour' | 'ip_day' | 'global_hour' | 'global_day';
      retryAfterSec: number;
      message: string;
    };

const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const MAX_BUCKETS = 2000;

interface CacheEntry {
  expiresAt: number;
  payload: Record<string, unknown>;
}

const preAuthIpBuckets = new Map<string, number[]>();
const userBuckets = new Map<string, number[]>();
const ipBuckets = new Map<string, number[]>();
const lastScanAtByUser = new Map<string, number>();
const inFlightByUser = new Set<string>();
let globalTimestamps: number[] = [];
const receiptCache = new Map<string, CacheEntry>();

function pruneList(list: number[] | undefined, windowStart: number): number[] {
  if (!list || list.length === 0) return [];
  return list.filter((ts) => ts > windowStart);
}

function pruneMapIfLarge(map: Map<string, number[]>, windowStart: number): void {
  if (map.size <= MAX_BUCKETS) return;
  for (const [key, list] of map.entries()) {
    const valid = pruneList(list, windowStart);
    if (valid.length === 0) map.delete(key);
    else map.set(key, valid);
  }
}

function secondsUntilWindowFrees(timestamps: number[], windowMs: number, now: number): number {
  if (timestamps.length === 0) return Math.ceil(windowMs / 1000);
  const oldest = timestamps[0];
  const waitMs = Math.max(1000, oldest + windowMs - now);
  return Math.ceil(waitMs / 1000);
}

export function extractClientIp(
  headers: Record<string, string | string[] | undefined> | undefined,
  remoteAddress?: string | undefined
): string {
  const pickHeader = (name: string): string => {
    const val = headers?.[name];
    if (typeof val === 'string') return val.trim();
    if (Array.isArray(val) && typeof val[0] === 'string') return val[0].trim();
    return '';
  };

  // Prefer platform-managed forwarded headers before generic X-Forwarded-For
  const vercelIp = pickHeader('x-vercel-forwarded-for').split(',')[0]?.trim();
  const realIp = pickHeader('x-real-ip');
  const forwarded = pickHeader('x-forwarded-for').split(',')[0]?.trim();
  const raw = vercelIp || realIp || forwarded || remoteAddress || 'unknown';
  return raw.slice(0, 64);
}

export function checkPreAuthIpRateLimit(ip: string, now = Date.now(), cfg = getQuotaConfig()): {
  allowed: boolean;
  retryAfterSec: number;
} {
  const key = ip || 'unknown';
  const windowStart = now - cfg.preAuthIpWindowMs;
  const recent = pruneList(preAuthIpBuckets.get(key), windowStart);
  if (recent.length >= cfg.preAuthIpMax) {
    preAuthIpBuckets.set(key, recent);
    return {
      allowed: false,
      retryAfterSec: secondsUntilWindowFrees(recent, cfg.preAuthIpWindowMs, now),
    };
  }
  recent.push(now);
  preAuthIpBuckets.set(key, recent);
  pruneMapIfLarge(preAuthIpBuckets, windowStart);
  return { allowed: true, retryAfterSec: 0 };
}

export function acquireUserScanLock(uid: string): boolean {
  if (inFlightByUser.has(uid)) return false;
  inFlightByUser.add(uid);
  return true;
}

export function releaseUserScanLock(uid: string): void {
  inFlightByUser.delete(uid);
}

export function computeReceiptHash(uid: string, buffer: Buffer): string {
  const hash = crypto.createHash('sha256');
  hash.update(uid);
  hash.update(':');
  hash.update(buffer);
  return hash.digest('hex');
}

export function getCachedReceiptResult(
  cacheKey: string,
  now = Date.now()
): Record<string, unknown> | null {
  const entry = receiptCache.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    receiptCache.delete(cacheKey);
    return null;
  }
  return entry.payload;
}

export function setCachedReceiptResult(
  cacheKey: string,
  payload: Record<string, unknown>,
  now = Date.now(),
  cfg = getQuotaConfig()
): void {
  if (receiptCache.size >= cfg.cacheMaxEntries) {
    for (const [k, v] of receiptCache.entries()) {
      if (v.expiresAt <= now) receiptCache.delete(k);
    }
    if (receiptCache.size >= cfg.cacheMaxEntries) {
      const firstKey = receiptCache.keys().next().value;
      if (firstKey) receiptCache.delete(firstKey);
    }
  }
  receiptCache.set(cacheKey, {
    expiresAt: now + cfg.cacheTtlMs,
    payload,
  });
}

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  if (!url.startsWith('https://')) return null;
  return { url, token };
}

async function redisIncrWithExpiry(
  cfg: { url: string; token: string },
  key: string,
  ttlSeconds: number
): Promise<number | null> {
  try {
    const resp = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', key],
        ['EXPIRE', key, String(ttlSeconds), 'NX'],
      ]),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as Array<{ result?: unknown }>;
    const count = data?.[0]?.result;
    return typeof count === 'number' && Number.isFinite(count) ? count : null;
  } catch {
    return null;
  }
}

export async function consumeReceiptScanQuota(params: {
  uid: string;
  ip: string;
  emailVerified: boolean;
  now?: number;
  config?: QuotaConfig;
}): Promise<QuotaDecision> {
  const { uid, ip, emailVerified } = params;
  const now = params.now ?? Date.now();
  const cfg = params.config ?? getQuotaConfig();

  const userHourMax = emailVerified ? cfg.userHourMax : cfg.unverifiedUserHourMax;
  const userDayMax = emailVerified ? cfg.userDayMax : cfg.unverifiedUserDayMax;

  // 1. Short per-user cooldown (stops burst clicking & simple scripts immediately)
  const lastAt = lastScanAtByUser.get(uid) ?? 0;
  if (cfg.cooldownMs > 0 && now - lastAt < cfg.cooldownMs) {
    const retryAfterSec = Math.max(1, Math.ceil((cfg.cooldownMs - (now - lastAt)) / 1000));
    return {
      allowed: false,
      reason: 'cooldown',
      retryAfterSec,
      message: `Please wait ${retryAfterSec}s before scanning another receipt.`,
    };
  }

  // 2. Distributed Redis quota when Upstash env vars are configured (shared across Vercel instances)
  const upstash = getUpstashConfig();
  if (upstash) {
    const hourBucket = Math.floor(now / ONE_HOUR_MS);
    const dayBucket = Math.floor(now / ONE_DAY_MS);
    const ipHash = crypto.createHash('sha256').update(ip || 'unknown').digest('hex').slice(0, 16);

    const [gHour, gDay, uHour, uDay, iHour, iDay] = await Promise.all([
      redisIncrWithExpiry(upstash, `kc:rs:gh:${hourBucket}`, 3660),
      redisIncrWithExpiry(upstash, `kc:rs:gd:${dayBucket}`, 86460),
      redisIncrWithExpiry(upstash, `kc:rs:uh:${uid}:${hourBucket}`, 3660),
      redisIncrWithExpiry(upstash, `kc:rs:ud:${uid}:${dayBucket}`, 86460),
      redisIncrWithExpiry(upstash, `kc:rs:ih:${ipHash}:${hourBucket}`, 3660),
      redisIncrWithExpiry(upstash, `kc:rs:id:${ipHash}:${dayBucket}`, 86460),
    ]);

    if (
      gHour !== null &&
      gDay !== null &&
      uHour !== null &&
      uDay !== null &&
      iHour !== null &&
      iDay !== null
    ) {
      const hourRetry = Math.max(60, Math.ceil(((hourBucket + 1) * ONE_HOUR_MS - now) / 1000));
      const dayRetry = Math.max(60, Math.ceil(((dayBucket + 1) * ONE_DAY_MS - now) / 1000));

      if (gDay > cfg.globalDayMax) {
        return {
          allowed: false,
          reason: 'global_day',
          retryAfterSec: dayRetry,
          message:
            'Daily receipt scanning limit has been reached for today. Please enter the expense manually.',
        };
      }
      if (gHour > cfg.globalHourMax) {
        return {
          allowed: false,
          reason: 'global_hour',
          retryAfterSec: hourRetry,
          message:
            'Receipt scanning is busy right now. Please try again later or enter the expense manually.',
        };
      }
      if (uDay > userDayMax) {
        return {
          allowed: false,
          reason: 'user_day',
          retryAfterSec: dayRetry,
          message: emailVerified
            ? `You have reached your daily limit of ${userDayMax} receipt scans. Please enter expenses manually until tomorrow.`
            : `Unverified accounts can scan up to ${userDayMax} receipts per day. Verify your email or enter expenses manually.`,
        };
      }
      if (uHour > userHourMax) {
        return {
          allowed: false,
          reason: 'user_hour',
          retryAfterSec: hourRetry,
          message: `You have reached the hourly limit of ${userHourMax} receipt scans. Please wait before trying again.`,
        };
      }
      if (iDay > cfg.ipDayMax) {
        return {
          allowed: false,
          reason: 'ip_day',
          retryAfterSec: dayRetry,
          message:
            'Daily receipt scanning limit reached from this network. Please enter the expense manually.',
        };
      }
      if (iHour > cfg.ipHourMax) {
        return {
          allowed: false,
          reason: 'ip_hour',
          retryAfterSec: hourRetry,
          message:
            'Too many receipt scans from this network. Please wait a bit before trying again.',
        };
      }

      lastScanAtByUser.set(uid, now);
      return {
        allowed: true,
        remainingDaily: Math.max(0, userDayMax - uDay),
        dailyLimit: userDayMax,
        source: 'redis',
      };
    }
  }

  // 3. Built-in multi-tier in-memory sliding window limiter
  const hourStart = now - ONE_HOUR_MS;
  const dayStart = now - ONE_DAY_MS;

  globalTimestamps = pruneList(globalTimestamps, dayStart);
  const globalHourCount = globalTimestamps.filter((ts) => ts > hourStart).length;
  if (globalTimestamps.length >= cfg.globalDayMax) {
    return {
      allowed: false,
      reason: 'global_day',
      retryAfterSec: secondsUntilWindowFrees(globalTimestamps, ONE_DAY_MS, now),
      message:
        'Daily receipt scanning limit has been reached for today. Please enter the expense manually.',
    };
  }
  if (globalHourCount >= cfg.globalHourMax) {
    const globalHourList = globalTimestamps.filter((ts) => ts > hourStart);
    return {
      allowed: false,
      reason: 'global_hour',
      retryAfterSec: secondsUntilWindowFrees(globalHourList, ONE_HOUR_MS, now),
      message:
        'Receipt scanning is busy right now. Please try again later or enter the expense manually.',
    };
  }

  const ipKey = ip || 'unknown';
  const ipDayList = pruneList(ipBuckets.get(ipKey), dayStart);
  const ipHourList = ipDayList.filter((ts) => ts > hourStart);
  if (ipDayList.length >= cfg.ipDayMax) {
    ipBuckets.set(ipKey, ipDayList);
    return {
      allowed: false,
      reason: 'ip_day',
      retryAfterSec: secondsUntilWindowFrees(ipDayList, ONE_DAY_MS, now),
      message:
        'Daily receipt scanning limit reached from this network. Please enter the expense manually.',
    };
  }
  if (ipHourList.length >= cfg.ipHourMax) {
    ipBuckets.set(ipKey, ipDayList);
    return {
      allowed: false,
      reason: 'ip_hour',
      retryAfterSec: secondsUntilWindowFrees(ipHourList, ONE_HOUR_MS, now),
      message:
        'Too many receipt scans from this network. Please wait a bit before trying again.',
    };
  }

  const userDayList = pruneList(userBuckets.get(uid), dayStart);
  const userHourList = userDayList.filter((ts) => ts > hourStart);
  if (userDayList.length >= userDayMax) {
    userBuckets.set(uid, userDayList);
    return {
      allowed: false,
      reason: 'user_day',
      retryAfterSec: secondsUntilWindowFrees(userDayList, ONE_DAY_MS, now),
      message: emailVerified
        ? `You have reached your daily limit of ${userDayMax} receipt scans. Please enter expenses manually until tomorrow.`
        : `Unverified accounts can scan up to ${userDayMax} receipts per day. Verify your email or enter expenses manually.`,
    };
  }
  if (userHourList.length >= userHourMax) {
    userBuckets.set(uid, userDayList);
    return {
      allowed: false,
      reason: 'user_hour',
      retryAfterSec: secondsUntilWindowFrees(userHourList, ONE_HOUR_MS, now),
      message: `You have reached the hourly limit of ${userHourMax} receipt scans. Please wait before trying again.`,
    };
  }

  // Record consumption
  globalTimestamps.push(now);
  ipDayList.push(now);
  ipBuckets.set(ipKey, ipDayList);
  userDayList.push(now);
  userBuckets.set(uid, userDayList);
  lastScanAtByUser.set(uid, now);

  pruneMapIfLarge(ipBuckets, dayStart);
  pruneMapIfLarge(userBuckets, dayStart);
  if (lastScanAtByUser.size > MAX_BUCKETS) {
    for (const [k, ts] of lastScanAtByUser.entries()) {
      if (now - ts > cfg.cooldownMs * 2) lastScanAtByUser.delete(k);
    }
  }

  return {
    allowed: true,
    remainingDaily: Math.max(0, userDayMax - userDayList.length),
    dailyLimit: userDayMax,
    source: 'memory',
  };
}

/**
 * Clears in-memory quota state (for automated unit tests only).
 */
export function __resetQuotaStateForTests(): void {
  preAuthIpBuckets.clear();
  userBuckets.clear();
  ipBuckets.clear();
  lastScanAtByUser.clear();
  inFlightByUser.clear();
  globalTimestamps = [];
  receiptCache.clear();
}
