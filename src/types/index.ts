import type { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'PKR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SAR';

export const SUPPORTED_CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'PKR', label: 'Pakistani Rupee (PKR)', symbol: 'Rs' },
  { code: 'USD', label: 'US Dollar (USD)', symbol: '$' },
  { code: 'EUR', label: 'Euro (EUR)', symbol: '€' },
  { code: 'GBP', label: 'British Pound (GBP)', symbol: '£' },
  { code: 'AED', label: 'UAE Dirham (AED)', symbol: 'AED' },
  { code: 'SAR', label: 'Saudi Riyal (SAR)', symbol: 'SAR' },
];

export const EXPENSE_CATEGORIES = [
  'Groceries',
  'Dining',
  'Utilities',
  'Rent',
  'Transport',
  'Supplies',
  'Entertainment',
  'Healthcare',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  defaultCurrency: CurrencyCode;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface GroupMemberSnapshot {
  uid: string;
  name: string;
  email: string;
  role: 'owner' | 'member';
}

export interface Group {
  id: string;
  name: string;
  description: string;
  currency: CurrencyCode;
  createdBy: string;
  memberIds: string[];
  members: Record<string, GroupMemberSnapshot>;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type SplitMethod = 'equal' | 'custom';

export interface ReceiptMeta {
  merchantName: string;
  receiptDate: string;
  totalMinor: number;
  currency: string;
  itemsCount: number;
  scannedWithAi: boolean;
}

export interface Expense {
  id: string;
  groupId: string;
  memberIds: string[];
  title: string;
  description: string;
  category: string;
  currency: CurrencyCode;
  amountMinor: number;
  paidBy: string;
  splitMethod: SplitMethod;
  participantIds: string[];
  splits: Record<string, number>;
  expenseDate: string;
  receiptMeta?: ReceiptMeta;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type SettlementStatus = 'pending' | 'paid';

export interface Settlement {
  id: string;
  groupId: string;
  memberIds: string[];
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
  currency: CurrencyCode;
  status: SettlementStatus;
  note: string;
  settledDate: string;
  recordedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ActivityType =
  | 'group_created'
  | 'member_added'
  | 'expense_created'
  | 'expense_updated'
  | 'expense_deleted'
  | 'settlement_recorded'
  | 'settlement_marked_paid';

export interface Activity {
  id: string;
  groupId: string;
  memberIds: string[];
  actorId: string;
  actorName: string;
  type: ActivityType;
  summary: string;
  relatedId: string;
  createdAt?: Timestamp | null;
}

export interface MemberBalance {
  uid: string;
  totalPaidMinor: number;
  totalShareMinor: number;
  settledPaidMinor: number;
  settledReceivedMinor: number;
  netBalanceMinor: number;
}

export interface SuggestedSettlement {
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
}

export interface ParsedReceiptLineItem {
  name: string;
  quantity: number;
  price: number;
}

export interface ScannedReceiptResult {
  isReadableReceipt: boolean;
  unreadableReason: string;
  merchantName: string;
  receiptDate: string;
  totalAmount: number;
  currency: string;
  suggestedCategory: string;
  items: ParsedReceiptLineItem[];
  validationWarning?: string;
}
