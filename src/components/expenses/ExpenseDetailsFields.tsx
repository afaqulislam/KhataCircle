import { EXPENSE_CATEGORIES, type Group } from '../../types';

interface ExpenseDetailsFieldsProps {
  groups: Group[];
  selectedGroup: Group | null;
  currentUserId?: string;
  title: string;
  amountInput: string;
  paidBy: string;
  category: string;
  expenseDate: string;
  description: string;
  onGroupChange: (groupId: string) => void;
  onTitleChange: (title: string) => void;
  onAmountChange: (amount: string) => void;
  onPaidByChange: (uid: string) => void;
  onCategoryChange: (cat: string) => void;
  onDateChange: (date: string) => void;
  onDescriptionChange: (desc: string) => void;
}

export function ExpenseDetailsFields({
  groups,
  selectedGroup,
  currentUserId,
  title,
  amountInput,
  paidBy,
  category,
  expenseDate,
  description,
  onGroupChange,
  onTitleChange,
  onAmountChange,
  onPaidByChange,
  onCategoryChange,
  onDateChange,
  onDescriptionChange,
}: ExpenseDetailsFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="exp-group" className="block text-[12px] font-medium text-muted mb-2">
            Group
          </label>
          <select
            id="exp-group"
            value={selectedGroup?.id || ''}
            onChange={(e) => onGroupChange(e.target.value)}
            className="kc-input px-4 py-3"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.currency})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="exp-title" className="block text-[12px] font-medium text-muted mb-2">
            Title
          </label>
          <input
            id="exp-title"
            type="text"
            maxLength={160}
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="e.g. Weekly groceries, Electricity bill"
            className="kc-input px-4 py-3"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label htmlFor="exp-amount" className="block text-[12px] font-medium text-muted mb-2">
            Total ({selectedGroup?.currency || 'PKR'})
          </label>
          <input
            id="exp-amount"
            type="text"
            inputMode="decimal"
            value={amountInput}
            onChange={(e) => onAmountChange(e.target.value)}
            placeholder="0.00"
            className="kc-input px-4 py-3 tabular-nums"
            required
          />
        </div>

        <div>
          <label htmlFor="exp-payer" className="block text-[12px] font-medium text-muted mb-2">
            Paid By
          </label>
          <select
            id="exp-payer"
            value={paidBy}
            onChange={(e) => onPaidByChange(e.target.value)}
            className="kc-input px-4 py-3"
          >
            {selectedGroup?.memberIds.map((uid) => (
              <option key={uid} value={uid}>
                {selectedGroup.members[uid]?.name || 'Member'}
                {uid === currentUserId ? ' (You)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="exp-cat" className="block text-[12px] font-medium text-muted mb-2">
            Category
          </label>
          <select
            id="exp-cat"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="kc-input px-4 py-3"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="exp-date" className="block text-[12px] font-medium text-muted mb-2">
            Date
          </label>
          <input
            id="exp-date"
            type="date"
            value={expenseDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="kc-input px-4 py-3"
            required
          />
        </div>
      </div>

      <div>
        <label htmlFor="exp-desc" className="block text-[12px] font-medium text-muted mb-2">
          Notes (Optional)
        </label>
        <textarea
          id="exp-desc"
          rows={2}
          maxLength={500}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Optional receipt notes or item details"
          className="kc-input px-4 py-3"
        />
      </div>
    </>
  );
}
