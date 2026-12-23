import { Link } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import { formatMinorCurrency } from '../../lib/finance';
import type { Group, Settlement } from '../../types';
import { Button } from '../ui/Button';
import { SegmentedTabs } from '../ui/SegmentedTabs';
import { SkeletonCardList } from '../ui/Skeleton';

export type RecordedStatusFilter = 'all' | 'pending' | 'paid';

const STATUS_FILTER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'paid', label: 'Paid' },
] as const;

interface RecordedSettlementsTableProps {
  loading: boolean;
  settlements: Settlement[];
  statusFilter: RecordedStatusFilter;
  groupMap: Map<string, Group>;
  currentUserId?: string;
  onStatusFilterChange: (filter: RecordedStatusFilter) => void;
  onMarkPaid: (group: Group, settlement: Settlement) => void;
}

export function RecordedSettlementsTable({
  loading,
  settlements,
  statusFilter,
  groupMap,
  currentUserId,
  onStatusFilterChange,
  onMarkPaid,
}: RecordedSettlementsTableProps) {
  return (
    <section className="kc-card overflow-hidden">
      <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] leading-[1.2] font-medium text-ink">Recorded Settlements</h2>
          <p className="text-[12px] text-faint mt-1">
            History of pending and paid settlement records
          </p>
        </div>

        <SegmentedTabs
          ariaLabel="Settlement status filter"
          options={STATUS_FILTER_OPTIONS}
          value={statusFilter}
          onChange={onStatusFilterChange}
          className="self-start"
        />
      </div>

      {loading ? (
        <div className="p-4">
          <SkeletonCardList count={3} label="Loading recorded settlements" />
        </div>
      ) : settlements.length === 0 ? (
        <div className="p-8 text-center text-[14px] text-muted">
          No {statusFilter === 'all' ? '' : statusFilter} settlements recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[14px]">
            <thead>
              <tr className="border-b border-hairline bg-card-raised text-left text-[12px] font-medium text-faint">
                <th className="py-3 px-6">Transfer</th>
                <th className="py-3 px-4">Group</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {settlements.map((stl) => {
                const grp = groupMap.get(stl.groupId);
                const fromName = grp?.members[stl.fromUserId]?.name || 'Member';
                const toName = grp?.members[stl.toUserId]?.name || 'Member';

                return (
                  <tr key={stl.id} className="hover:bg-card-raised/60 transition-colors">
                    <td className="py-4 px-6 font-medium text-ink whitespace-nowrap">
                      {fromName} to {toName}
                    </td>
                    <td className="py-4 px-4 text-muted whitespace-nowrap">
                      {grp ? (
                        <Link
                          to={`/groups/${grp.id}`}
                          className="text-lime hover:underline rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                        >
                          {grp.name}
                        </Link>
                      ) : (
                        'Group'
                      )}
                    </td>
                    <td className="py-4 px-4 text-faint tabular-nums whitespace-nowrap">
                      {stl.settledDate}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                          stl.status === 'paid' ? 'text-lime' : 'text-muted'
                        }`}
                      >
                        {stl.status === 'paid' ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>{stl.status === 'paid' ? 'Paid' : 'Pending'}</span>
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right tabular-nums font-semibold text-ink whitespace-nowrap">
                      {formatMinorCurrency(stl.amountMinor, stl.currency)}
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      {stl.status === 'pending' && grp ? (
                        !currentUserId ||
                        currentUserId === stl.fromUserId ||
                        currentUserId === stl.toUserId ||
                        currentUserId === stl.recordedBy ||
                        currentUserId === grp.createdBy ? (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => onMarkPaid(grp, stl)}
                          >
                            Mark Paid
                          </Button>
                        ) : (
                          <span className="text-[12px] text-faint">Awaiting confirmation</span>
                        )
                      ) : (
                        <span className="text-[12px] text-faint">Confirmed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
