import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator } from 'lucide-react';
import { BrandMark } from '../components/AppShell';
import { LiveLedgerDemo } from '../components/landing/LiveLedgerDemo';
import { getButtonClasses } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

export function LandingPage() {
  const { firebaseUser } = useAuth();
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-screen bg-woday-light text-woday-ink flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-6 focus:py-4 focus:bg-woday-dark focus:text-woday-on-dark focus:rounded-[20px] focus:text-[14px] focus:font-semibold"
      >
        Skip to Main Content
      </a>

      <header className="bg-woday-dark text-woday-on-dark sticky top-0 z-30 border-b border-woday-muted-dark/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-4 sm:gap-8">
          <Link
            to="/"
            className="flex items-center gap-3 text-[16px] leading-[1.2] font-bold text-woday-on-dark font-display whitespace-nowrap shrink-0 rounded-[10px] hover:text-woday-muted-light hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark transition-colors duration-200 ease-in-out"
          >
            <BrandMark tone="light" />
            <span>KhataCircle</span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-8 text-[14px] leading-[1.5] font-normal text-woday-on-dark"
          >
            <a
              href="#live-ledger"
              className="hover:text-woday-muted-light hover:underline transition-colors duration-200 ease-in-out whitespace-nowrap shrink-0 rounded-[10px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
            >
              Live Ledger
            </a>
            <a
              href="#how-it-works"
              className="hover:text-woday-muted-light hover:underline transition-colors duration-200 ease-in-out whitespace-nowrap shrink-0 rounded-[10px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
            >
              How It Works
            </a>
            <a
              href="#capabilities"
              className="hover:text-woday-muted-light hover:underline transition-colors duration-200 ease-in-out whitespace-nowrap shrink-0 rounded-[10px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
            >
              Accounting Rules
            </a>
          </nav>

          <div className="shrink-0">
            <Link
              to={firebaseUser ? '/dashboard' : '/login'}
              className={getButtonClasses('inverted', 'md')}
            >
              {firebaseUser ? 'Open Dashboard' : 'Sign In'}
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <section id="live-ledger" className="bg-woday-dark text-woday-on-dark py-16 sm:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 pt-2 sm:pt-4">
              <h1 className="text-[30px] sm:text-[60px] lg:text-[80px] leading-[1.2] font-normal text-woday-on-dark font-display mb-6">
                Split Expenses. Settle Smarter.
              </h1>
              <p className="text-[16px] leading-[1.5] text-woday-muted-light max-w-[44ch] mb-8">
                A shared ledger for roommates, university students, and friend groups. Record
                bills, scan receipts, and see the exact transfers needed to square up.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={firebaseUser ? '/dashboard' : '/register'}
                  className={getButtonClasses('inverted', 'lg')}
                >
                  {firebaseUser ? 'Open Workspace' : 'Create Free Account'}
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
            </div>

            <LiveLedgerDemo />
          </div>
        </section>

        <section id="how-it-works" className="bg-woday-light py-16 sm:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 rounded-[30px] overflow-hidden bg-woday-surface min-h-[260px]">
              {!imgError ? (
                <img
                  src="/src/assets/images/hero_shared_ledger_1795858679656.jpg"
                  alt="Housemates reviewing shared household bills together"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-10 text-center">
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

            <div className="lg:col-span-6 woday-card p-8 sm:p-10 flex flex-col justify-between">
              <div className="mb-8">
                <h2 className="text-[30px] sm:text-[60px] leading-[1.2] font-normal text-woday-ink font-display">
                  Built Like a Real Ledger
                </h2>
                <p className="mt-3 text-[16px] leading-[1.5] text-woday-muted-dark max-w-[54ch]">
                  Three steps keep hostel rooms, apartments, and group trips out of messy
                  spreadsheets.
                </p>
              </div>

              <div className="divide-y divide-woday-light border-t border-b border-woday-light">
                <div className="py-5">
                  <h3 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                    1. Create a Shared Group
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-dark max-w-[56ch]">
                    Pick a currency such as PKR, USD, GBP, or EUR and add roommates or friends using
                    their registered email.
                  </p>
                </div>

                <div className="py-5">
                  <h3 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                    2. Record Bills or Scan Receipts
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.5] text-woday-muted-dark max-w-[56ch]">
                    Split totals equally or enter exact custom amounts per person. Upload a paper
                    bill to pre-fill merchant, date, and items for your review before saving.
                  </p>
                </div>

                <div className="py-5">
                  <h3 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                    3. Settle in Fewer Transfers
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
              <h2 className="text-[30px] sm:text-[60px] leading-[1.2] font-normal text-woday-on-dark font-display">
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
              <div className="woday-card p-8">
                <h3 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                  Integer Minor-Unit Splits
                </h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-woday-muted-dark">
                  Amounts convert to integer paisa or cents before dividing so rounding drift never
                  drops or creates money.
                </p>
              </div>

              <div className="woday-card p-8">
                <h3 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                  Verified Receipt Scanning
                </h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-woday-muted-dark">
                  Server-side extraction pulls merchant, date, and line items, and waits for your
                  manual review before saving.
                </p>
              </div>

              <div className="woday-card p-8">
                <h3 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                  Private to Group Members
                </h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-woday-muted-dark">
                  Database rules verify membership on every read and write so only people inside a
                  group see its bills.
                </p>
              </div>

              <div className="woday-card p-8">
                <h3 className="text-[26px] leading-[1.2] font-normal text-woday-ink font-display">
                  Honest Settlement Records
                </h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-woday-muted-dark">
                  Mark settlements paid after transferring cash or bank funds outside the app,
                  keeping a clear payment trail.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-woday-dark text-woday-on-dark border-t border-woday-muted-dark/40 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[14px] leading-[1.5]">
          <div className="flex items-center gap-3">
            <BrandMark tone="light" />
            <span className="font-bold text-woday-on-dark font-display">KhataCircle</span>
          </div>
          <div className="flex items-center gap-6">
            <Link
              to="/login"
              className="text-woday-on-dark hover:text-woday-muted-light hover:underline transition-colors duration-200 ease-in-out rounded-[10px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-woday-on-dark hover:text-woday-muted-light hover:underline transition-colors duration-200 ease-in-out rounded-[10px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-woday-on-dark"
            >
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
