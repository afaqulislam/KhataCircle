import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { EXPENSE_CATEGORIES, type ScannedReceiptResult } from '../../types';
import { Button } from '../ui/Button';

interface ReceiptReviewFormProps {
  result: ScannedReceiptResult;
  merchant: string;
  amount: string;
  currency: string;
  date: string;
  category: string;
  onMerchantChange: (val: string) => void;
  onAmountChange: (val: string) => void;
  onCurrencyChange: (val: string) => void;
  onDateChange: (val: string) => void;
  onCategoryChange: (val: string) => void;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ReceiptReviewForm({
  result,
  merchant,
  amount,
  currency,
  date,
  category,
  onMerchantChange,
  onAmountChange,
  onCurrencyChange,
  onDateChange,
  onCategoryChange,
  onCancel,
  onSubmit,
}: ReceiptReviewFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-center gap-2 text-[12px] leading-[1.5] font-semibold text-woday-ink">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Review and confirm extracted fields</span>
      </div>

      {result.validationWarning && (
        <div className="p-3 rounded-[10px] bg-woday-light border border-woday-ink flex items-start gap-2 text-[12px] leading-[1.5] text-woday-ink">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{result.validationWarning}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="receipt-merchant"
          className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-1"
        >
          Merchant or Title
        </label>
        <input
          id="receipt-merchant"
          type="text"
          value={merchant}
          onChange={(e) => onMerchantChange(e.target.value)}
          placeholder="Enter merchant name"
          className="woday-input px-3 py-2"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="receipt-amount"
            className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-1"
          >
            Total Amount
          </label>
          <input
            id="receipt-amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => onAmountChange(e.target.value)}
            placeholder="0.00"
            className="woday-input px-3 py-2 tabular-nums"
            required
          />
        </div>
        <div>
          <label
            htmlFor="receipt-currency"
            className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-1"
          >
            Currency
          </label>
          <input
            id="receipt-currency"
            type="text"
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value.toUpperCase())}
            placeholder="e.g. PKR"
            className="woday-input px-3 py-2"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="receipt-date"
            className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-1"
          >
            Receipt Date
          </label>
          <input
            id="receipt-date"
            type="date"
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            className="woday-input px-3 py-2"
          />
        </div>
        <div>
          <label
            htmlFor="receipt-category"
            className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-1"
          >
            Category
          </label>
          <select
            id="receipt-category"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="woday-input px-3 py-2"
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {result.items.length > 0 && (
        <div className="border border-woday-muted-light rounded-[10px] p-3 bg-woday-light max-h-36 overflow-y-auto">
          <p className="text-[12px] leading-[1.5] font-semibold text-woday-ink mb-1">
            Line Items ({result.items.length})
          </p>
          <ul className="space-y-1 text-[12px] leading-[1.5] text-woday-muted-dark">
            {result.items.map((item, idx) => (
              <li key={idx} className="flex justify-between gap-2">
                <span className="truncate">
                  {item.quantity}x {item.name}
                </span>
                <span className="tabular-nums shrink-0">{item.price.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="secondary" size="md" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="md">
          Apply to Expense
        </Button>
      </div>
    </form>
  );
}
