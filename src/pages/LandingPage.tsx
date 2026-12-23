import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Menu, X } from 'lucide-react';
import { BrandMark } from '../components/AppShell';
import { LiveLedgerDemo } from '../components/landing/LiveLedgerDemo';
import { ReceiptPipelineShowcase } from '../components/landing/ReceiptPipelineShowcase';
import { getButtonClasses } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

const LANDING_LINKS = [
  { href: '#live-ledger', label: 'Live Ledger' },
  { href: '#receipt-engine', label: 'Receipt Engine' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#capabilities', label: 'Accounting Rules' },
] as const;

export function LandingPage() {
  const { firebaseUser } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-woday-light text-woday-ink flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-6 focus:py-4 focus:bg-woday-dark focus:text-woday-on-dark focus:rounded-[20px] focus:text-[14px] focus:font-semibold"
      >
        Skip to Main Content
      </a>

      <header className="bg-woday-dark text-woday-on-dark sticky top-0 z-30 border-b border-woday-muted-dark/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-4 sm:gap-8">
          <Link
            to="/"
            className="flex items-center gap-3 text-[16px] leading-[1.2] font-bold text-woday-on-dark font-display whitespace-nowrap shrink-0 rounded-[10px] hover:text-woday-muted-light transition-colors duration-200 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
          >
            <BrandMark tone="light" />
            <span>KhataCircle</span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden lg:flex items-center gap-8 text-[14px] leading-[1.5] font-normal text-woday-on-dark"
          >
            {LANDING_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-woday-muted-light hover:underline transition-colors duration-200 ease-in-out whitespace-nowrap shrink-0 rounded-[10px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {!firebaseUser && (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center px-3 py-2 min-h-[40px] text-[14px] leading-[1.5] font-normal text-woday-on-dark hover:text-woday-muted-light hover:underline transition-colors duration-200 ease-in-out whitespace-nowrap rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
              >
                Sign In
              </Link>
            )}
            <Link
              to={firebaseUser ? '/dashboard' : '/register'}
              className={getButtonClasses('inverted', 'sm')}
            >
              {firebaseUser ? 'Open Dashboard' : 'Create Account'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] text-woday-on-dark hover:bg-woday-btn-hover transition-colors duration-200 ease-in-out cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile landing navigation"
            className="lg:hidden border-t border-woday-muted-dark/40 bg-woday-dark px-4 py-4 space-y-1"
          >
            {LANDING_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 min-h-[44px] text-[14px] leading-[1.5] text-woday-on-dark hover:bg-woday-btn-hover rounded-[10px] transition-colors duration-200 ease-in-out"
              >
                {item.label}
              </a>
            ))}
            {!firebaseUser && (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 min-h-[44px] text-[14px] leading-[1.5] font-semibold text-woday-on-dark hover:bg-woday-btn-hover rounded-[10px] transition-colors duration-200 ease-in-out"
              >
                Sign In to Existing Ledger
              </Link>
            )}
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <section id="live-ledger" className="bg-woday-dark text-woday-on-dark py-12 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 pt-2 sm:pt-4">
              <h1 className="text-[36px] sm:text-[52px] lg:text-[60px] leading-[1.08] font-normal text-woday-on-dark font-display mb-6">
                Split Expenses. Settle Smarter.
              </h1>
              <p className="text-[16px] leading-[1.5] text-woday-muted-light max-w-[44ch] mb-8">
                A shared ledger for roommates, university students, and friend groups. Log bills in
                exact minor units, scan paper receipts with human review, and settle in the fewest
                transfers.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={firebaseUser ? '/dashboard' : '/register'}
                  className={getButtonClasses('inverted', 'lg')}
                >
                  <span>{firebaseUser ? 'Open Workspace' : 'Create Free Account'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
                {!firebaseUser && (
                  <Link
                    to="/login"
                    className="text-[14px] leading-[1.5] font-semibold text-woday-on-dark hover:text-woday-muted-light hover:underline px-3 py-3 min-h-[44px] inline-flex items-center transition-colors duration-200 ease-in-out whitespace-nowrap rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
                  >
                    Sign In to Existing Ledger
                  </Link>
                )}
              </div>

              <div className="mt-10 pt-6 border-t border-woday-muted-dark/40 grid grid-cols-3 gap-4">
                <div>
                  <p className="text-[16px] leading-[1.2] font-bold text-woday-on-dark font-display tabular-nums">
                    0.01 Unit
                  </p>
                  <p className="mt-1 text-[12px] leading-[1.5] text-woday-muted-light">
                    Integer paisa &amp; cent math
                  </p>
                </div>
                <div>
                  <p className="text-[16px] leading-[1.2] font-bold text-woday-on-dark font-display tabular-nums">
                    6 Currencies
                  </p>
                  <p className="mt-1 text-[12px] leading-[1.5] text-woday-muted-light">
                    PKR, USD, GBP, EUR, AED, SAR
                  </p>
                </div>
                <div>
                  <p className="text-[16px] leading-[1.2] font-bold text-woday-on-dark font-display tabular-nums">
                    Zero-Sum
                  </p>
                  <p className="mt-1 text-[12px] leading-[1.5] text-woday-muted-light">
                    Audited every calculation
                  </p>
                </div>
              </div>
            </div>

            <LiveLedgerDemo />
          </div>
        </section>

        <section id="receipt-engine" className="bg-woday-light py-16 sm:py-24">
          <ReceiptPipelineShowcase />
        </section>

        <section
          id="how-it-works"
          className="bg-woday-surface py-16 sm:py-24 border-t border-b border-woday-light"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 rounded-[30px] overflow-hidden bg-woday-light min-h-[280px]">
              {!imgError ? (
                <img
                  src="/src/assets/images/hero_shared_ledger_1795858679656.jpg"
                  alt="Housemates reviewing shared household bills together"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[280px] flex flex-col items-center justify-center p-10 text-center">
                  <Calculator className="w-8 h-8 text-woday-ink mb-3" aria-hidden="true" />
                  <p className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                    Transparent Group Ledgers
                  </p>
                  <p className="text-[14px] leading-[1.5] text-woday-muted-dark mt-2 max-w-xs">
                    Every shared expense and settlement stays clear for every member.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 bg-woday-light rounded-[30px] p-8 sm:p-10 flex flex-col justify-between">
              <div className="mb-8">
                <p className="text-[14px] leading-[1.5] font-semibold text-woday-muted-dark mb-2">
                  How It Works
                </p>
                <h2 className="text-[30px] sm:text-[48px] leading-[1.12] font-normal text-woday-ink font-display">
                  Built Like a Real Ledger
                </h2>
                <p className="mt-3 text-[16px] leading-[1.5] text-woday-muted-dark max-w-[54ch]">
                  Three disciplined steps keep hostel rooms, apartments, and group trips out of
                  messy spreadsheets.
                </p>
              </div>

              <div className="divide-y divide-woday-muted-light/30 border-t border-b border-woday-muted-light/30">
                <div className="py-5">
                  <h3 className="text-[22px] sm:text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                    01. Create a Shared Group
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-dark max-w-[56ch]">
                    Pick a currency such as PKR, USD, GBP, EUR, AED, or SAR and add roommates or
                    friends using their registered email.
                  </p>
                </div>

                <div className="py-5">
                  <h3 className="text-[22px] sm:text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                    02. Record Bills or Scan Receipts
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-dark max-w-[56ch]">
                    Split totals equally or enter exact custom amounts per person. Upload a paper
                    bill to pre-fill merchant, date, and line items for manual review before saving.
                  </p>
                </div>

                <div className="py-5">
                  <h3 className="text-[22px] sm:text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                    03. Settle in Fewer Transfers
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-dark max-w-[56ch]">
                    KhataCircle reduces tangled group balances into a short transfer checklist and
                    records confirmation when money changes hands.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="capabilities" className="bg-woday-dark text-woday-on-dark py-16 sm:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4">
              <p className="text-[14px] leading-[1.5] font-semibold text-woday-muted-light mb-3">
                Accounting &amp; Security Rules
              </p>
              <h2 className="text-[30px] sm:text-[48px] leading-[1.12] font-normal text-woday-on-dark font-display">
                Exact Math Across Every Rupee
              </h2>
              <p className="mt-4 text-[16px] leading-[1.5] text-woday-muted-light max-w-[40ch]">
                Every group balance sheet checks out to zero before suggesting a single transfer.
              </p>
              <div className="mt-8">
                <Link
                  to={firebaseUser ? '/dashboard' : '/register'}
                  className={getButtonClasses('inverted', 'md')}
                >
                  {firebaseUser ? 'Open Dashboard' : 'Start Your Ledger'}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="sm:col-span-2 woday-card p-8 flex flex-col justify-between gap-6">
                <div>
                  <h3 className="text-[24px] sm:text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                    01. Integer Minor-Unit Splits
                  </h3>
                  <p className="mt-3 text-[14px] leading-[1.5] text-woday-muted-dark max-w-[60ch]">
                    Amounts convert to integer paisa or cents before dividing so IEEE-754 floating
                    point rounding drift never drops or creates money.
                  </p>
                </div>
                <div className="p-4 rounded-[10px] bg-woday-light flex flex-wrap items-center justify-between gap-3 text-[12px] leading-[1.5] tabular-nums">
                  <span className="font-semibold text-woday-ink">
                    Example: PKR 1,000.00 split 3 ways
                  </span>
                  <span className="text-woday-muted-dark">
                    33,334 + 33,333 + 33,333 = 100,000 paisa (Exact)
                  </span>
                </div>
              </div>

              <div className="woday-card p-8">
                <h3 className="text-[22px] sm:text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                  02. Verified Receipt Scanning
                </h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-woday-muted-dark">
                  Server-side extraction pulls merchant, date, and line items, and waits for your
                  manual review before saving to the group ledger.
                </p>
              </div>

              <div className="woday-card p-8">
                <h3 className="text-[22px] sm:text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                  03. Group-Scoped Privacy
                </h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-woday-muted-dark">
                  Database rules verify membership on every read and write, while email invites use
                  SHA-256 lookup hashes rather than exposing public member directories.
                </p>
              </div>

              <div className="sm:col-span-2 rounded-[20px] border border-woday-muted-dark/50 p-8 text-woday-on-dark">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-[22px] sm:text-[26px] leading-[1.2] font-normal text-woday-on-dark font-display">
                      04. Honest External Settlement Records
                    </h3>
                    <p className="mt-3 text-[14px] leading-[1.5] text-woday-muted-light max-w-[58ch]">
                      Mark settlements paid after transferring cash, Raast, SadaPay, or bank funds
                      outside the app. Use Pending while waiting for confirmation; paid records are
                      locked as permanent audit entries.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-woday-light py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-8">
            <div className="woday-card rounded-[30px] p-8 sm:p-12 border border-woday-muted-light/25 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div>
                <h2 className="text-[30px] sm:text-[40px] leading-[1.15] font-normal text-woday-ink font-display max-w-[20ch]">
                  One Honest Ledger for Every Shared Expense
                </h2>
                <p className="mt-3 text-[16px] leading-[1.5] text-woday-muted-dark max-w-[52ch]">
                  Set up your apartment, hostel room, or group trip in under a minute and keep every
                  bill transparent.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <Link
                  to={firebaseUser ? '/dashboard' : '/register'}
                  className={getButtonClasses('primary', 'lg')}
                >
                  <span>{firebaseUser ? 'Open Dashboard' : 'Create Free Account'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
                {!firebaseUser && (
                  <Link to="/login" className={getButtonClasses('secondary', 'lg')}>
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-woday-dark text-woday-on-dark border-t border-woday-muted-dark/40 py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8 text-[14px] leading-[1.5]">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <BrandMark tone="light" />
              <span className="font-bold text-woday-on-dark font-display">KhataCircle</span>
            </div>
            <p className="text-[12px] leading-[1.5] text-woday-muted-light">
              Shared expense ledger and smart settlement engine. © 2026 KhataCircle.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            {LANDING_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-woday-muted-light hover:text-woday-on-dark hover:underline transition-colors duration-200 ease-in-out rounded-[10px] py-1"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/login"
              className="text-woday-on-dark hover:text-woday-muted-light hover:underline transition-colors duration-200 ease-in-out rounded-[10px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-woday-on-dark font-semibold hover:text-woday-muted-light hover:underline transition-colors duration-200 ease-in-out rounded-[10px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
            >
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
