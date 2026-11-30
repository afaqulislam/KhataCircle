import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, LogOut } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/ui/Button';
import { MemberAvatar } from '../components/ui/MemberAvatar';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../contexts/AuthContext';
import { formatUserFacingError } from '../lib/errors';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '../types';

export function ProfilePage() {
  const { profile, saveProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(profile?.name || '');
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(
    profile?.defaultCurrency || 'PKR'
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setDefaultCurrency(profile.defaultCurrency);
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setError(null);
    setSaving(true);
    try {
      await saveProfile({ name: name.trim(), defaultCurrency });
      showToast('Saved account preferences.', 'success');
    } catch (err) {
      setError(formatUserFacingError(err, 'Unable to save profile right now.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/');
  };

  return (
    <AppShell title="Account">
      <div className="max-w-2xl space-y-6">
        <div className="woday-dark-block p-6">
          <div className="woday-card p-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <MemberAvatar uid={profile?.uid} name={profile?.name || 'Member'} size="lg" />
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-woday-ink font-display truncate">
                  {profile?.name || 'Member'}
                </h2>
                <p className="text-sm text-woday-muted-dark truncate">{profile?.email}</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-woday-ink bg-woday-light px-3 py-1 rounded-[120px] shrink-0">
              {profile?.defaultCurrency || 'PKR'}
            </span>
          </div>
        </div>

        <div className="woday-card p-6 sm:p-8">
          <h2 className="text-base font-semibold text-woday-ink font-display">Preferences</h2>
          <p className="text-sm text-woday-muted-dark mt-1 mb-6">
            Update how your name appears to group members and choose your default currency.
          </p>

          {error && (
            <div
              role="alert"
              className="mb-5 p-4 rounded-[20px] bg-woday-light border-2 border-woday-dark flex items-start gap-3 text-sm font-semibold text-woday-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-woday-ink mb-2">
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="woday-input px-4 py-3 text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-xs font-semibold text-woday-ink mb-2">
                Registered Email
              </label>
              <input
                id="prof-email"
                type="email"
                value={profile?.email || ''}
                disabled
                className="woday-input px-4 py-3 text-sm"
              />
              <p className="mt-1 text-xs text-woday-muted-dark">
                Friends use this email to add you to expense groups.
              </p>
            </div>

            <div>
              <label htmlFor="prof-curr" className="block text-xs font-semibold text-woday-ink mb-2">
                Default Currency
              </label>
              <select
                id="prof-curr"
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
                className="woday-input px-4 py-3 text-sm"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-4 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-woday-muted-light/30">
              <Button
                type="button"
                variant="danger"
                onClick={handleSignOut}
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>

              <Button type="submit" variant="primary" loading={saving}>
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
