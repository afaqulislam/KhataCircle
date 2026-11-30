import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Plus, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { GroupPreviewAside } from '../components/groups/GroupPreviewAside';
import { Button, getButtonClasses } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../contexts/AuthContext';
import { formatUserFacingError } from '../lib/errors';
import { isValidEmail } from '../lib/validation';
import { createGroup } from '../services/db';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '../types';

export function CreateGroupPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(profile?.defaultCurrency || 'PKR');
  const [memberEmailInput, setMemberEmailInput] = useState('');
  const [memberEmails, setMemberEmails] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddEmailChip = () => {
    setError(null);
    const cleaned = memberEmailInput.trim().toLowerCase();
    if (!cleaned) return;
    if (!isValidEmail(cleaned)) return setError('Enter a valid email address.');
    if (profile && cleaned === profile.email.toLowerCase()) {
      return setError('You are automatically included as the group creator.');
    }
    if (memberEmails.includes(cleaned)) return setError('That email is already listed.');
    setMemberEmails((prev) => [...prev, cleaned]);
    setMemberEmailInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || submitting) return;
    setError(null);
    if (!name.trim()) return setError('Group name is required.');

    setSubmitting(true);
    try {
      const groupId = await createGroup({
        name: name.trim(),
        description: description.trim(),
        currency,
        creator: profile,
        initialMemberEmails: memberEmails,
      });
      showToast(`Created group "${name.trim()}".`, 'success');
      navigate(`/groups/${groupId}`);
    } catch (err) {
      setError(formatUserFacingError(err, 'Unable to create group right now. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Create Group"
      breadcrumb="Groups"
      action={
        <Link to="/groups" className={getButtonClasses('secondary', 'sm')}>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </Link>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 woday-card p-6 sm:p-10">
          <h2 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
            New Shared Ledger
          </h2>
          <p className="text-[14px] leading-[1.5] text-woday-muted-dark mt-2 mb-6">
            Choose a currency and invite registered KhataCircle members by email.
          </p>

          {error && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-[10px] bg-woday-light border-2 border-woday-dark flex items-start gap-3 text-[14px] leading-[1.5] text-woday-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="grp-name"
                className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
              >
                Group Name
              </label>
              <input
                id="grp-name"
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Hostel Room 204, Apartment 4B, Hunza Trip"
                className="woday-input px-4 py-3"
                required
              />
            </div>

            <div>
              <label
                htmlFor="grp-desc"
                className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
              >
                Description (Optional)
              </label>
              <textarea
                id="grp-desc"
                rows={3}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What shared expenses will this group track?"
                className="woday-input px-4 py-3"
              />
            </div>

            <div>
              <label
                htmlFor="grp-currency"
                className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
              >
                Group Currency
              </label>
              <select
                id="grp-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="woday-input sm:w-72 px-4 py-3"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="grp-members"
                className="block text-[12px] leading-[1.5] font-semibold text-woday-ink mb-2"
              >
                Invite Members by Email (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  id="grp-members"
                  type="email"
                  value={memberEmailInput}
                  onChange={(e) => setMemberEmailInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddEmailChip();
                    }
                  }}
                  placeholder="friend@university.edu"
                  className="woday-input flex-1 px-4 py-3"
                />
                <Button type="button" variant="secondary" onClick={handleAddEmailChip}>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add</span>
                </Button>
              </div>
              <p className="mt-2 text-[12px] leading-[1.5] text-woday-muted-dark">
                Invited friends must already have a KhataCircle account. You can add members later as
                well.
              </p>

              {memberEmails.length > 0 && (
                <ul className="mt-3 divide-y divide-woday-light border border-woday-muted-light rounded-[10px]">
                  {memberEmails.map((em) => (
                    <li
                      key={em}
                      className="px-4 py-3 flex items-center justify-between text-[14px] leading-[1.5]"
                    >
                      <span className="text-woday-ink truncate">{em}</span>
                      <button
                        type="button"
                        onClick={() => setMemberEmails((prev) => prev.filter((x) => x !== em))}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-woday-muted-dark hover:text-woday-ink rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark cursor-pointer"
                        aria-label={`Remove ${em}`}
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-4 flex items-center justify-end gap-3 border-t border-woday-light">
              <Link to="/groups" className={getButtonClasses('secondary', 'md')}>
                Cancel
              </Link>
              <Button type="submit" variant="primary" loading={submitting}>
                <span>{submitting ? 'Creating...' : 'Create Group'}</span>
              </Button>
            </div>
          </form>
        </div>

        <GroupPreviewAside
          name={name}
          description={description}
          currency={currency}
          memberCount={1 + memberEmails.length}
          owner={profile}
        />
      </div>
    </AppShell>
  );
}
