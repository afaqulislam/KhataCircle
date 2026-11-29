import type {
  CurrencyCode,
  Expense,
  MemberBalance,
  Settlement,
  SuggestedSettlement,
} from '../types';

/**
 * Parses a decimal major-unit amount (e.g. "1250.50") into exact integer minor units
 * (e.g. 125050 paisa/cents) without using floating-point multiplication.
 */
export function parseMajorToMinor(raw: string | number): number | null {
  const str = typeof raw === 'number' ? raw.toFixed(2) : raw.trim();
  if (!str) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(str)) return null;

  const [wholePart, fracPart = ''] = str.split('.');
  const paddedFrac = (fracPart + '00').slice(0, 2);
  const wholeInt = Number.parseInt(wholePart, 10);
  const fracInt = Number.parseInt(paddedFrac, 10);

  if (!Number.isSafeInteger(wholeInt) || !Number.isSafeInteger(fracInt)) {
    return null;
  }

  const total = wholeInt * 100 + fracInt;
  if (!Number.isSafeInteger(total) || total < 0 || total > 100_000_000_000) {
    return null;
  }

  return total;
}

/**
 * Formats integer minor units back to a human-readable major-unit decimal string.
 */
export function minorToDecimalString(amountMinor: number): string {
  const safe = Math.trunc(amountMinor);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${frac}`;
}

/**
 * Formats integer minor units with currency prefix and grouping separators.
 */
export function formatMinorCurrency(
  amountMinor: number,
  currency: CurrencyCode | string = 'PKR',
  options?: { showPlus?: boolean }
): string {
  const safe = Math.trunc(amountMinor);
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  const formattedWhole = whole.toLocaleString('en-US');
  const prefix = isNegative ? '-' : options?.showPlus && safe > 0 ? '+' : '';
  return `${prefix}${currency} ${formattedWhole}.${frac}`;
}

/**
 * Deterministically divides an integer totalMinor among participantIds.
 * Sorts participantIds so remainder distribution is deterministic regardless of UI selection order.
 * Remainder minor units (0..n-1) are assigned +1 each to the first `remainder` sorted participants.
 * Invariant: sum(splits) === totalMinor.
 */
export function computeEqualSplits(
  totalMinor: number,
  participantIds: string[]
): Record<string, number> {
  const uniqueSorted = Array.from(new Set(participantIds)).sort();
  if (uniqueSorted.length === 0) {
    throw new Error('At least one participant is required to split an expense.');
  }
  if (!Number.isInteger(totalMinor) || totalMinor <= 0) {
    throw new Error('Total amount in minor units must be a positive integer.');
  }

  const count = uniqueSorted.length;
  const baseShare = Math.floor(totalMinor / count);
  const remainder = totalMinor % count;

  const splits: Record<string, number> = {};
  for (let i = 0; i < count; i += 1) {
    splits[uniqueSorted[i]] = baseShare + (i < remainder ? 1 : 0);
  }
  return splits;
}

/**
 * Validates custom split amounts against totalMinor using exact integer arithmetic.
 */
export function validateCustomSplits(
  totalMinor: number,
  splits: Record<string, number>,
  participantIds: string[]
): { valid: boolean; sumMinor: number; diffMinor: number; error?: string } {
  if (!Number.isInteger(totalMinor) || totalMinor <= 0) {
    return {
      valid: false,
      sumMinor: 0,
      diffMinor: 0,
      error: 'Total amount must be greater than zero.',
    };
  }
  if (participantIds.length === 0) {
    return {
      valid: false,
      sumMinor: 0,
      diffMinor: totalMinor,
      error: 'Select at least one participant.',
    };
  }

  let sumMinor = 0;
  for (const uid of participantIds) {
    const val = splits[uid];
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 0) {
      return {
        valid: false,
        sumMinor,
        diffMinor: totalMinor - sumMinor,
        error: 'Each custom split must be a non-negative currency amount.',
      };
    }
    sumMinor += val;
  }

  const diffMinor = totalMinor - sumMinor;
  if (diffMinor !== 0) {
    return {
      valid: false,
      sumMinor,
      diffMinor,
      error: 'Custom split amounts must add up exactly to the total expense.',
    };
  }

  return { valid: true, sumMinor, diffMinor: 0 };
}

/**
 * Calculates per-member financial summary and net balance in integer minor units.
 * Net Balance = Total Paid - Total Share + Paid Settlements Outgoing - Paid Settlements Incoming.
 * Invariant: sum of all member netBalanceMinor values strictly equals 0.
 */
export function calculateGroupBalances(
  memberIds: string[],
  expenses: Expense[],
  settlements: Settlement[]
): Record<string, MemberBalance> {
  const balances: Record<string, MemberBalance> = {};
  const allIds = new Set<string>(memberIds);

  for (const exp of expenses) {
    allIds.add(exp.paidBy);
    for (const pid of Object.keys(exp.splits || {})) {
      allIds.add(pid);
    }
  }
  for (const stl of settlements) {
    allIds.add(stl.fromUserId);
    allIds.add(stl.toUserId);
  }

  for (const uid of allIds) {
    balances[uid] = {
      uid,
      totalPaidMinor: 0,
      totalShareMinor: 0,
      settledPaidMinor: 0,
      settledReceivedMinor: 0,
      netBalanceMinor: 0,
    };
  }

  for (const exp of expenses) {
    const amt = Math.trunc(exp.amountMinor);
    if (balances[exp.paidBy]) {
      balances[exp.paidBy].totalPaidMinor += amt;
      balances[exp.paidBy].netBalanceMinor += amt;
    }

    for (const [pid, rawShare] of Object.entries(exp.splits || {})) {
      const share = Math.trunc(rawShare);
      if (balances[pid]) {
        balances[pid].totalShareMinor += share;
        balances[pid].netBalanceMinor -= share;
      }
    }
  }

  for (const stl of settlements) {
    if (stl.status !== 'paid') continue;
    const amt = Math.trunc(stl.amountMinor);
    if (balances[stl.fromUserId]) {
      balances[stl.fromUserId].settledPaidMinor += amt;
      balances[stl.fromUserId].netBalanceMinor += amt;
    }
    if (balances[stl.toUserId]) {
      balances[stl.toUserId].settledReceivedMinor += amt;
      balances[stl.toUserId].netBalanceMinor -= amt;
    }
  }

  return balances;
}

/**
 * Simplifies group debts to minimize the number of settlement transfers needed
 * so every member reaches a 0 net balance.
 * Deterministic and integer-exact.
 */
export function simplifyGroupDebts(
  balances: Record<string, MemberBalance>
): SuggestedSettlement[] {
  const creditors: { uid: string; amount: number }[] = [];
  const debtors: { uid: string; amount: number }[] = [];

  for (const b of Object.values(balances)) {
    if (b.netBalanceMinor > 0) {
      creditors.push({ uid: b.uid, amount: b.netBalanceMinor });
    } else if (b.netBalanceMinor < 0) {
      debtors.push({ uid: b.uid, amount: -b.netBalanceMinor });
    }
  }

  // Sort descending by amount, then lexicographically by uid for determinism
  creditors.sort((a, b) => b.amount - a.amount || a.uid.localeCompare(b.uid));
  debtors.sort((a, b) => b.amount - a.amount || a.uid.localeCompare(b.uid));

  const suggestions: SuggestedSettlement[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Math.min(debtor.amount, creditor.amount);

    if (transfer > 0) {
      suggestions.push({
        fromUserId: debtor.uid,
        toUserId: creditor.uid,
        amountMinor: transfer,
      });
    }

    debtor.amount -= transfer;
    creditor.amount -= transfer;

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  return suggestions;
}

/**
 * Verifies zero-sum conservation invariant across member balances.
 */
export function verifyZeroSumInvariant(balances: Record<string, MemberBalance>): boolean {
  const sum = Object.values(balances).reduce((acc, b) => acc + b.netBalanceMinor, 0);
  return sum === 0;
}
