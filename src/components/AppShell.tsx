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

export function BrandMark({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const bg = tone === 'dark' ? '#000000' : '#ffffff';
  const fg = tone === 'dark' ? '#ffffff' : '#000000';
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="24" height="24" rx="10" fill={bg} />
      <circle cx="12" cy="12" r="5.5" stroke={fg} strokeWidth="1.9" />
      <path d="M12 6.5V17.5M12 12L15.75 8.75" stroke={fg} strokeWidth="1.75" strokeLinecap="round" />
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
    `group flex items-center gap-3 px-4 py-3 min-h-[44px] rounded-[20px] text-[14px] leading-[1.5] transition-[background-color,color] duration-200 ease-in-out whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark ${
      isActive
        ? 'bg-woday-surface text-woday-ink font-semibold'
        : 'text-woday-muted-light hover:text-woday-on-dark font-normal'
    }`;

  const renderNavContent = (onNavigate?: () => void) => (
    <>
      <div className="px-4 pt-4 pb-3">
        <Link
          to="/expenses/new"
          onClick={onNavigate}
          className={getButtonClasses('inverted', 'md', 'w-full')}
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Record Expense</span>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto" aria-label="Primary navigation">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} onClick={onNavigate} className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <Icon
                    aria-hidden="true"
                    className={`w-4 h-4 shrink-0 transition-colors duration-200 ease-in-out ${
                      isActive ? 'text-woday-ink' : 'text-woday-muted-light group-hover:text-woday-on-dark'
                    }`}
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-woday-muted-dark/40">
        <div className="flex items-center gap-3 px-2 py-2">
          <MemberAvatar uid={profile?.uid} name={profile?.name || 'Member'} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] leading-[1.5] font-semibold text-woday-on-dark truncate">
              {profile?.name || 'Member'}
            </p>
            <p className="text-[12px] leading-[1.5] text-woday-muted-light truncate">
              {profile?.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 w-full min-h-[44px] flex items-center gap-2 px-3 py-2 text-[14px] leading-[1.5] font-normal text-woday-muted-light hover:text-woday-on-dark rounded-[20px] transition-[background-color,color] duration-200 ease-in-out whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-woday-light text-woday-ink flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-6 focus:py-4 focus:bg-woday-dark focus:text-woday-on-dark focus:rounded-[20px] focus:text-[14px] focus:font-semibold"
      >
        Skip to Main Content
      </a>

      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-woday-dark text-woday-on-dark">
        <div className="h-16 px-6 flex items-center border-b border-woday-muted-dark/40">
          <Link
            to="/dashboard"
            className="flex items-center gap-3 text-[16px] leading-[1.2] font-bold text-woday-on-dark font-display whitespace-nowrap shrink-0 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
          >
            <BrandMark tone="light" />
            <span>KhataCircle</span>
          </Link>
        </div>
        {renderNavContent()}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-woday-dark/60 transition-opacity duration-[400ms] ease-out"
            onClick={closeMobile}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            tabIndex={-1}
            className="relative w-72 max-w-[84vw] bg-woday-dark text-woday-on-dark h-full flex flex-col z-10 focus:outline-none"
          >
            <div className="h-16 px-6 flex items-center justify-between border-b border-woday-muted-dark/40">
              <Link
                to="/dashboard"
                onClick={closeMobile}
                className="flex items-center gap-3 text-[16px] leading-[1.2] font-bold text-woday-on-dark font-display whitespace-nowrap rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
              >
                <BrandMark tone="light" />
                <span>KhataCircle</span>
              </Link>
              <button
                type="button"
                onClick={closeMobile}
                className="min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center text-woday-muted-light hover:text-woday-on-dark rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavContent(closeMobile)}
          </aside>
        </div>
      )}

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="h-16 bg-woday-surface border-b border-woday-light px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 inline-flex items-center justify-center text-woday-ink hover:bg-woday-light rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-dark cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              {breadcrumb && (
                <>
                  <span className="hidden sm:inline text-[14px] leading-[1.5] text-woday-muted-dark truncate">
                    {breadcrumb}
                  </span>
                  <span className="hidden sm:inline text-woday-muted-light" aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <h1 className="text-[26px] leading-[1.2] font-normal text-woday-ink truncate font-display">
                {title}
              </h1>
            </div>
          </div>

          {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-6xl w-full mx-auto focus:outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
