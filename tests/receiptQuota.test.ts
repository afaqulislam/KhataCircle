import assert from 'node:assert/strict';
import test from 'node:test';
import {
  __resetQuotaStateForTests,
  acquireUserScanLock,
  checkPreAuthIpRateLimit,
  computeReceiptHash,
  consumeReceiptScanQuota,
  extractClientIp,
  getCachedReceiptResult,
  releaseUserScanLock,
  setCachedReceiptResult,
  type QuotaConfig,
} from '../server/receiptQuota.ts';

const baseConfig: QuotaConfig = {
  cooldownMs: 10_000,
  preAuthIpWindowMs: 60_000,
  preAuthIpMax: 3,
  userHourMax: 3,
  userDayMax: 4,
  unverifiedUserHourMax: 1,
  unverifiedUserDayMax: 2,
  ipHourMax: 4,
  ipDayMax: 6,
  globalHourMax: 5,
  globalDayMax: 7,
  cacheTtlMs: 60_000,
  cacheMaxEntries: 10,
};

test('extractClientIp prefers platform-managed headers over raw remoteAddress', () => {
  assert.equal(
    extractClientIp({ 'x-vercel-forwarded-for': '203.0.113.5, 10.0.0.1' }, '127.0.0.1'),
    '203.0.113.5'
  );
  assert.equal(extractClientIp({ 'x-real-ip': '198.51.100.8' }, '127.0.0.1'), '198.51.100.8');
  assert.equal(extractClientIp({}, '127.0.0.1'), '127.0.0.1');
});

test('pre-auth IP limiter blocks unauthenticated bursts with Retry-After', () => {
  __resetQuotaStateForTests();
  const t0 = 1_000_000;
  assert.equal(checkPreAuthIpRateLimit('203.0.113.1', t0, baseConfig).allowed, true);
  assert.equal(checkPreAuthIpRateLimit('203.0.113.1', t0 + 100, baseConfig).allowed, true);
  assert.equal(checkPreAuthIpRateLimit('203.0.113.1', t0 + 200, baseConfig).allowed, true);
  const blocked = checkPreAuthIpRateLimit('203.0.113.1', t0 + 300, baseConfig);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test('concurrency lock blocks parallel scans for the same user until released', () => {
  __resetQuotaStateForTests();
  assert.equal(acquireUserScanLock('u1'), true);
  assert.equal(acquireUserScanLock('u1'), false);
  assert.equal(acquireUserScanLock('u2'), true);
  releaseUserScanLock('u1');
  assert.equal(acquireUserScanLock('u1'), true);
  releaseUserScanLock('u1');
  releaseUserScanLock('u2');
});

test('cooldown and stricter unverified user limits block rapid/bot scans', async () => {
  __resetQuotaStateForTests();
  const t0 = 2_000_000;

  const first = await consumeReceiptScanQuota({
    uid: 'bot1',
    ip: '198.51.100.1',
    emailVerified: false,
    now: t0,
    config: baseConfig,
  });
  assert.equal(first.allowed, true);
  if (first.allowed) assert.equal(first.remainingDaily, 1);

  // Too soon -> cooldown
  const tooSoon = await consumeReceiptScanQuota({
    uid: 'bot1',
    ip: '198.51.100.1',
    emailVerified: false,
    now: t0 + 2_000,
    config: baseConfig,
  });
  assert.equal(tooSoon.allowed, false);
  if (!tooSoon.allowed) assert.equal(tooSoon.reason, 'cooldown');

  // After cooldown -> unverified hourly limit (1/hr)
  const overHour = await consumeReceiptScanQuota({
    uid: 'bot1',
    ip: '198.51.100.1',
    emailVerified: false,
    now: t0 + 15_000,
    config: baseConfig,
  });
  assert.equal(overHour.allowed, false);
  if (!overHour.allowed) assert.equal(overHour.reason, 'user_hour');
});

test('global and IP limits protect API key quota across multiple accounts', async () => {
  __resetQuotaStateForTests();
  const t0 = 3_000_000;

  for (let i = 1; i <= 4; i++) {
    const res = await consumeReceiptScanQuota({
      uid: `u${i}`,
      ip: '203.0.113.9',
      emailVerified: true,
      now: t0 + i * 1000,
      config: baseConfig,
    });
    assert.equal(res.allowed, true);
  }

  // 5th account from the same IP hits ip_hour cap (4)
  const ipBlocked = await consumeReceiptScanQuota({
    uid: 'u5',
    ip: '203.0.113.9',
    emailVerified: true,
    now: t0 + 5000,
    config: baseConfig,
  });
  assert.equal(ipBlocked.allowed, false);
  if (!ipBlocked.allowed) assert.equal(ipBlocked.reason, 'ip_hour');

  // 5th global scan from a different IP succeeds, 6th hits global_hour cap (5)
  const g5 = await consumeReceiptScanQuota({
    uid: 'u5',
    ip: '203.0.113.10',
    emailVerified: true,
    now: t0 + 6000,
    config: baseConfig,
  });
  assert.equal(g5.allowed, true);

  const g6 = await consumeReceiptScanQuota({
    uid: 'u6',
    ip: '203.0.113.11',
    emailVerified: true,
    now: t0 + 7000,
    config: baseConfig,
  });
  assert.equal(g6.allowed, false);
  if (!g6.allowed) assert.equal(g6.reason, 'global_hour');
});

test('duplicate receipt image cache is scoped per user and expires after TTL', () => {
  __resetQuotaStateForTests();
  const buf = Buffer.from('sample-receipt-bytes');
  const keyA = computeReceiptHash('userA', buf);
  const keyB = computeReceiptHash('userB', buf);
  assert.notEqual(keyA, keyB);

  const t0 = 4_000_000;
  setCachedReceiptResult(keyA, { totalAmount: 450 }, t0, baseConfig);
  assert.deepEqual(getCachedReceiptResult(keyA, t0 + 1000), { totalAmount: 450 });
  assert.equal(getCachedReceiptResult(keyB, t0 + 1000), null);
  assert.equal(getCachedReceiptResult(keyA, t0 + baseConfig.cacheTtlMs + 1), null);
});
