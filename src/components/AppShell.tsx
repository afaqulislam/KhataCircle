import React, { useCallback, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Clock,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';
import { getButtonClasses } from './ui/Button';
import { MemberAvatar } from './ui/MemberAvatar';

interface AppShellProps {
  title: string;
  breadcrumb?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

const PRIMARY_NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/groups', label: 'Groups', icon: FolderKanban },
  { to: '/settlements', label: 'Settlements', icon: ArrowLeftRight },
  { to: '/history', label: 'Transactions', icon: Clock },
  { to: '/profile', label: 'Account', icon: User },
];

export function BrandMark({ tone = 'lime' }: { tone?: 'dark' | 'light' | 'lime' }) {
  const bg = tone === 'light' ? '#BFF010' : '#0F0F0F';
  const fg = tone === 'light' ? '#000000' : '#BFF010';
  const border = tone === 'light' ? 'none' : 'rgba(191,240,16,0.35)';
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="24" height="24" rx="8" fill={bg} stroke={border} strokeWidth="1" />
      <circle cx="12" cy="12" r="5.5" stroke={fg} strokeWidth="1.9" />
      <path d="M12 6.5V17.5M12 12L15.75 8.75" stroke={fg} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function AppShell({ title, breadcrumb, action, children }: AppShellProps) {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const drawerRef = useAccessibleDialog(mobileOpen, closeMobile);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 px-4 py-3 min-h-[46px] rounded-[14px] text-[15px] leading-[1.4] transition-[background-color,color] duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
      isActive
        ? 'bg-card-raised text-lime font-semibold border border-hairline'
        : 'text-muted hover:text-ink hover:bg-white/[0.06] font-medium border border-transparent'
    }`;

  const renderNavContent = (onNavigate?: () => void) => (
    <>
      <div className="px-4 pt-5 pb-3">
        <Link
          to="/expenses/new"
          onClick={onNavigate}
          className={getButtonClasses('primary', 'md', 'w-full')}
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Record Expense</span>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto" aria-label="Primary navigation">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} onClick={onNavigate} className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <Icon
                    aria-hidden="true"
                    className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                      isActive ? 'text-lime' : 'text-faint group-hover:text-ink'
                    }`}
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-hairline">
        <div className="flex items-center gap-3 px-2 py-2">
          <MemberAvatar uid={profile?.uid} name={profile?.name || 'Member'} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] leading-[1.4] font-semibold text-ink truncate">
              {profile?.name || 'Member'}
            </p>
            <p className="text-[12px] leading-[1.4] text-muted truncate">{profile?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 w-full min-h-[44px] flex items-center gap-2 px-3 py-2 text-[14px] font-medium text-muted hover:text-ink hover:bg-white/[0.06] rounded-[14px] transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-void text-ink flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-6 focus:py-3.5 focus:bg-lime focus:text-black focus:rounded-[16px] focus:text-[14px] focus:font-semibold"
      >
        Skip to Main Content
      </a>

      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-surface border-r border-hairline text-ink">
        <div className="h-[72px] px-6 flex items-center border-b border-hairline">
          <Link
            to="/dashboard"
            className="flex items-center gap-3 text-[20px] leading-none font-semibold text-ink font-display whitespace-nowrap shrink-0 rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <BrandMark />
            <span>KhataCircle</span>
          </Link>
        </div>
        {renderNavContent()}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity duration-300"
            onClick={closeMobile}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            tabIndex={-1}
            className="relative w-72 max-w-[84vw] bg-surface border-r border-hairline text-ink h-full flex flex-col z-10 focus:outline-none"
          >
            <div className="h-[72px] px-6 flex items-center justify-between border-b border-hairline">
              <Link
                to="/dashboard"
                onClick={closeMobile}
                className="flex items-center gap-3 text-[20px] leading-none font-semibold text-ink font-display whitespace-nowrap rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
              >
                <BrandMark />
                <span>KhataCircle</span>
              </Link>
              <button
                type="button"
                onClick={closeMobile}
                className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center text-muted hover:text-ink hover:bg-white/[0.06] rounded-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavContent(closeMobile)}
          </aside>
        </div>
      )}

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 bg-void">
        <header className="h-[72px] bg-void/85 backdrop-blur-md border-b border-hairline px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 inline-flex items-center justify-center text-ink hover:bg-white/[0.06] rounded-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              {breadcrumb && (
                <>
                  <span className="hidden sm:inline text-[14px] text-muted truncate">
                    {breadcrumb}
                  </span>
                  <span className="hidden sm:inline text-faint" aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <h1 className="text-[22px] sm:text-[26px] leading-[1.2] font-semibold text-ink truncate font-display">
                {title}
              </h1>
            </div>
          </div>

          {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1240px] w-full mx-auto focus:outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
