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

test('parseMajorToMinor parses exact decimal strings without floating-point error', () => {
  assert.equal(parseMajorToMinor('19.99'), 1999);
  assert.equal(parseMajorToMinor('1250.5'), 125050);
  assert.equal(parseMajorToMinor('1000'), 100000);
  assert.equal(parseMajorToMinor('0.01'), 1);
  assert.equal(parseMajorToMinor('-10.00'), null);
  assert.equal(parseMajorToMinor('12.345'), null);
  assert.equal(parseMajorToMinor('abc'), null);
});

test('computeEqualSplits distributes remainder deterministically and sums exactly', () => {
  const splits = computeEqualSplits(1000, ['u3', 'u1', 'u2']);
  assert.equal(splits.u1, 334);
  assert.equal(splits.u2, 333);
  assert.equal(splits.u3, 333);
  const sum = Object.values(splits).reduce((a, b) => a + b, 0);
  assert.equal(sum, 1000);
});

test('validateCustomSplits enforces exact integer total match', () => {
  const ok = validateCustomSplits(1500, { u1: 1000, u2: 500 }, ['u1', 'u2']);
  assert.equal(ok.valid, true);
  assert.equal(ok.diffMinor, 0);

  const mismatch = validateCustomSplits(1500, { u1: 1000, u2: 400 }, ['u1', 'u2']);
  assert.equal(mismatch.valid, false);
  assert.equal(mismatch.diffMinor, 100);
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
