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
        <div className="kc-card glow-bottom-left p-6 sm:p-7 overflow-hidden">
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <MemberAvatar uid={profile?.uid} name={profile?.name || 'Member'} size="lg" />
              <div className="min-w-0">
                <h2 className="text-[20px] font-medium text-ink truncate">
                  {profile?.name || 'Member'}
                </h2>
                <p className="text-[13px] text-muted truncate mt-0.5">{profile?.email}</p>
              </div>
            </div>
            <span className="kc-chip-lime text-[12px] font-medium shrink-0">
              {profile?.defaultCurrency || 'PKR'}
            </span>
          </div>
        </div>

        <div className="kc-card p-6 sm:p-8">
          <h2 className="text-[20px] font-medium text-ink">Preferences</h2>
          <p className="text-[13px] text-muted mt-1 mb-6">
            Update how your name appears to group members and choose your default currency.
          </p>

          {error && (
            <div
              role="alert"
              className="mb-5 p-4 rounded-[14px] bg-card-raised border border-white/40 flex items-start gap-3 text-[14px] leading-[1.5] text-ink"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-ink" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="prof-name" className="block text-[12px] font-medium text-muted mb-2">
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="kc-input px-4 py-3"
                required
              />
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-[12px] font-medium text-muted mb-2">
                Registered Email
              </label>
              <input
                id="prof-email"
                type="email"
                value={profile?.email || ''}
                disabled
                className="kc-input px-4 py-3"
              />
              <p className="mt-1.5 text-[12px] text-faint">
                Friends use this email to add you to expense groups.
              </p>
            </div>

            <div>
              <label htmlFor="prof-curr" className="block text-[12px] font-medium text-muted mb-2">
                Default Currency
              </label>
              <select
                id="prof-curr"
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
                className="kc-input px-4 py-3"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-4 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-hairline">
              <Button type="button" variant="danger" onClick={handleSignOut}>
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
