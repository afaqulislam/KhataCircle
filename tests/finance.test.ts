import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateGroupBalances,
  computeEqualSplits,
  formatMinorCurrency,
  parseMajorToMinor,
  simplifyGroupDebts,
  validateCustomSplits,
  verifyZeroSumInvariant,
} from '../src/lib/finance.ts';
import type { Expense, Settlement } from '../src/types/index.ts';

test('parseMajorToMinor parses exact decimal and comma-grouped strings without floating-point error', () => {
  assert.equal(parseMajorToMinor('19.99'), 1999);
  assert.equal(parseMajorToMinor('1250.5'), 125050);
  assert.equal(parseMajorToMinor('1,250.50'), 125050);
  assert.equal(parseMajorToMinor('1,000,000'), 100000000);
  assert.equal(parseMajorToMinor('1000'), 100000);
  assert.equal(parseMajorToMinor('0.01'), 1);
  assert.equal(parseMajorToMinor('1,2'), null);
  assert.equal(parseMajorToMinor('12,34.50'), null);
  assert.equal(parseMajorToMinor('-10.00'), null);
  assert.equal(parseMajorToMinor('12.345'), null);
  assert.equal(parseMajorToMinor('abc'), null);
  assert.equal(parseMajorToMinor(Number.NaN), null);
  assert.equal(parseMajorToMinor(Number.POSITIVE_INFINITY), null);
  assert.equal(parseMajorToMinor(Number.NEGATIVE_INFINITY), null);
});

test('computeEqualSplits distributes remainder deterministically and sums exactly', () => {
  const splits = computeEqualSplits(1000, ['u3', 'u1', 'u2']);
  assert.equal(splits.u1, 334);
  assert.equal(splits.u2, 333);
  assert.equal(splits.u3, 333);
  assert.equal(
    Object.values(splits).reduce((a, b) => a + b, 0),
    1000
  );

  // Smallest positive amount across 3 members
  const pennySplits = computeEqualSplits(1, ['u1', 'u2', 'u3']);
  assert.equal(
    Object.values(pennySplits).reduce((a, b) => a + b, 0),
    1
  );
  assert.deepEqual(Object.values(pennySplits).sort(), [0, 0, 1]);

  // Duplicate participantIds are deduplicated
  const deduped = computeEqualSplits(1000, ['u1', 'u1', 'u2']);
  assert.deepEqual(deduped, { u1: 500, u2: 500 });
});

test('computeEqualSplits rotates remainder fairly and deterministically with rotationSeed', () => {
  const members = ['u1', 'u2', 'u3'];
  const firstRun = computeEqualSplits(100, members, '2026-11-20:milk');
  const repeatRun = computeEqualSplits(100, members, '2026-11-20:milk');
  assert.deepEqual(firstRun, repeatRun);

  const recipients = new Set<string>();
  for (let i = 0; i < 20; i += 1) {
    const splits = computeEqualSplits(1, members, `2026-11-${String(i + 1).padStart(2, '0')}:bill-${i}`);
    assert.equal(
      Object.values(splits).reduce((a, b) => a + b, 0),
      1
    );
    const extraUid = Object.entries(splits).find(([, v]) => v === 1)?.[0];
    if (extraUid) recipients.add(extraUid);
  }
  assert.equal(recipients.size, 3);
});

test('validateCustomSplits enforces exact integer total match and deduplicates participants', () => {
  const ok = validateCustomSplits(1500, { u1: 1000, u2: 500 }, ['u1', 'u2']);
  assert.equal(ok.valid, true);
  assert.equal(ok.diffMinor, 0);

  const deduped = validateCustomSplits(1500, { u1: 1000, u2: 500 }, ['u1', 'u1', 'u2']);
  assert.equal(deduped.valid, true);
  assert.equal(deduped.sumMinor, 1500);

  const mismatch = validateCustomSplits(1500, { u1: 1000, u2: 400 }, ['u1', 'u2']);
  assert.equal(mismatch.valid, false);
  assert.equal(mismatch.diffMinor, 100);
});

test('simplifyGroupDebts cancels exact-opposite pairs before greedy matching', () => {
  const balances = {
    a: { uid: 'a', totalPaidMinor: 0, totalShareMinor: 0, settledPaidMinor: 0, settledReceivedMinor: 0, netBalanceMinor: 1000 },
    b: { uid: 'b', totalPaidMinor: 0, totalShareMinor: 0, settledPaidMinor: 0, settledReceivedMinor: 0, netBalanceMinor: 700 },
    c: { uid: 'c', totalPaidMinor: 0, totalShareMinor: 0, settledPaidMinor: 0, settledReceivedMinor: 0, netBalanceMinor: -700 },
    d: { uid: 'd', totalPaidMinor: 0, totalShareMinor: 0, settledPaidMinor: 0, settledReceivedMinor: 0, netBalanceMinor: -1000 },
  };
  assert.equal(verifyZeroSumInvariant(balances), true);
  const transfers = simplifyGroupDebts(balances);
  assert.equal(transfers.length, 2);
  assert.deepEqual(transfers, [
    { fromUserId: 'd', toUserId: 'a', amountMinor: 1000 },
    { fromUserId: 'c', toUserId: 'b', amountMinor: 700 },
  ]);
});

test('calculateGroupBalances and simplifyGroupDebts reconcile to zero across multi-expense and settlement scenarios', () => {
  const memberIds = ['alice', 'bob', 'carol', 'dave'];
  const expenses: Expense[] = [
    {
      id: 'exp_1',
      groupId: 'grp_1',
      memberIds,
      title: 'Groceries',
      description: '',
      category: 'Groceries',
      currency: 'PKR',
      amountMinor: 400000, // PKR 4,000.00
      paidBy: 'alice',
      splitMethod: 'equal',
      participantIds: memberIds,
      splits: computeEqualSplits(400000, memberIds),
      expenseDate: '2026-11-20',
      createdBy: 'alice',
    },
    {
      id: 'exp_2',
      groupId: 'grp_1',
      memberIds,
      title: 'Electricity Bill',
      description: '',
      category: 'Utilities',
      currency: 'PKR',
      amountMinor: 200000, // PKR 2,000.00
      paidBy: 'bob',
      splitMethod: 'custom',
      participantIds: ['bob', 'carol'],
      splits: { bob: 50000, carol: 150000 },
      expenseDate: '2026-11-21',
      createdBy: 'bob',
    },
  ];

  // Paid settlement: dave pays alice 500.00 PKR (50000 minor)
  // Pending settlement should NOT alter net balances
  const settlements: Settlement[] = [
    {
      id: 'stl_1',
      groupId: 'grp_1',
      memberIds,
      fromUserId: 'dave',
      toUserId: 'alice',
      amountMinor: 50000,
      currency: 'PKR',
      status: 'paid',
      note: 'Partial payment',
      settledDate: '2026-11-22',
      recordedBy: 'dave',
    },
    {
      id: 'stl_2',
      groupId: 'grp_1',
      memberIds,
      fromUserId: 'carol',
      toUserId: 'alice',
      amountMinor: 100000,
      currency: 'PKR',
      status: 'pending',
      note: 'Pending',
      settledDate: '2026-11-23',
      recordedBy: 'carol',
    },
  ];

  const balances = calculateGroupBalances(memberIds, expenses, settlements);
  assert.equal(verifyZeroSumInvariant(balances), true);

  // Alice paid 400000, share 100000, received 50000 => net +250000
  assert.equal(balances.alice.netBalanceMinor, 250000);
  // Bob paid 200000, share 100000 + 50000 = 150000 => net +50000
  assert.equal(balances.bob.netBalanceMinor, 50000);
  // Carol paid 0, share 100000 + 150000 = 250000 => net -250000
  assert.equal(balances.carol.netBalanceMinor, -250000);
  // Dave paid 0, share 100000, settledPaid 50000 => net -50000
  assert.equal(balances.dave.netBalanceMinor, -50000);

  const simplified = simplifyGroupDebts(balances);
  // Optimal simplification: Carol -> Alice 250000, Dave -> Bob 50000 (only 2 transfers!)
  assert.equal(simplified.length, 2);
  assert.deepEqual(simplified[0], {
    fromUserId: 'carol',
    toUserId: 'alice',
    amountMinor: 250000,
  });
  assert.deepEqual(simplified[1], {
    fromUserId: 'dave',
    toUserId: 'bob',
    amountMinor: 50000,
  });

  assert.equal(formatMinorCurrency(250000, 'PKR'), 'PKR 2,500.00');
});
