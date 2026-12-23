import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatLocalIsoDate,
  isValidCurrencyCode,
  isValidDateString,
  isValidEmail,
  normalizeEmail,
} from '../src/lib/validation.ts';

test('isValidDateString accepts real calendar dates and rejects rollovers and out-of-range years', () => {
  assert.equal(isValidDateString('2026-11-20'), true);
  assert.equal(isValidDateString('2024-02-29'), true); // Leap year
  assert.equal(isValidDateString('2026-02-29'), false); // Non-leap year
  assert.equal(isValidDateString('2026-02-31'), false); // Rollover
  assert.equal(isValidDateString('2026-04-31'), false); // April has 30 days
  assert.equal(isValidDateString('9999-99-99'), false);
  assert.equal(isValidDateString('1899-12-31'), false);
  assert.equal(isValidDateString('2101-01-01'), false);
  assert.equal(isValidDateString('2026-1-5'), false);
  assert.equal(isValidDateString(''), false);
});

test('formatLocalIsoDate formats local year, month, and day with zero padding', () => {
  const localDate = new Date(2026, 0, 5, 23, 55, 0);
  assert.equal(formatLocalIsoDate(localDate), '2026-01-05');
});

test('normalizeEmail and isValidEmail handle whitespace, casing, and malformed inputs', () => {
  assert.equal(normalizeEmail('  Alice@Example.EDU '), 'alice@example.edu');
  assert.equal(isValidEmail('alice@example.edu'), true);
  assert.equal(isValidEmail('alice@sub.example.co.uk'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('a@b'), false);
  assert.equal(isValidEmail(''), false);
});

test('isValidCurrencyCode matches the 6 supported ISO currencies', () => {
  for (const code of ['PKR', 'USD', 'GBP', 'EUR', 'AED', 'SAR']) {
    assert.equal(isValidCurrencyCode(code), true);
  }
  assert.equal(isValidCurrencyCode('INR'), false);
  assert.equal(isValidCurrencyCode('pkr'), false);
  assert.equal(isValidCurrencyCode(''), false);
});
