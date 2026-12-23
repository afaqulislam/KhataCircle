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
    <section className="woday-card overflow-hidden">
      <div className="px-6 py-4 border-b border-woday-muted-light/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-woday-ink font-display">
            Recorded Settlements
          </h2>
          <p className="text-xs text-woday-muted-dark mt-1">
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
        <div className="p-8 text-center text-sm text-woday-muted-dark">
          No {statusFilter === 'all' ? '' : statusFilter} settlements recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-woday-muted-light/30 bg-woday-light text-left text-xs font-semibold text-woday-muted-dark">
                <th className="py-3 px-6">Transfer</th>
                <th className="py-3 px-4">Group</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-woday-muted-light/30">
              {settlements.map((stl) => {
                const grp = groupMap.get(stl.groupId);
                const fromName = grp?.members[stl.fromUserId]?.name || 'Member';
                const toName = grp?.members[stl.toUserId]?.name || 'Member';

                return (
                  <tr key={stl.id} className="hover:bg-woday-light/60 transition-colors">
                    <td className="py-4 px-6 font-semibold text-woday-ink whitespace-nowrap">
                      {fromName} to {toName}
                    </td>
                    <td className="py-4 px-4 text-woday-muted-dark whitespace-nowrap">
                      {grp ? (
                        <Link
                          to={`/groups/${grp.id}`}
                          className="text-woday-ink hover:underline rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark"
                        >
                          {grp.name}
                        </Link>
                      ) : (
                        'Group'
                      )}
                    </td>
                    <td className="py-4 px-4 text-woday-muted-dark tabular-nums whitespace-nowrap">
                      {stl.settledDate}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-2 text-xs font-semibold ${
                          stl.status === 'paid' ? 'text-woday-ink' : 'text-woday-muted-dark'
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
                    <td className="py-4 px-4 text-right tabular-nums font-semibold text-woday-ink whitespace-nowrap">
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
                          <span className="text-xs text-woday-muted-dark">Awaiting confirmation</span>
                        )
                      ) : (
                        <span className="text-xs text-woday-muted-dark">Confirmed</span>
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
