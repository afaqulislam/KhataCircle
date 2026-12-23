import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Compass,
  GraduationCap,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/AppShell';
import { LiveLedgerDemo } from '../components/landing/LiveLedgerDemo';
import { ReceiptPipelineShowcase } from '../components/landing/ReceiptPipelineShowcase';
import { getButtonClasses } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

import imgRoommates from '../assets/images/kc_roommates_kitchen_1798041629482.jpg';
import imgStudents from '../assets/images/kc_students_cafe_1798041630286.jpg';
import imgReceiptDesk from '../assets/images/kc_receipt_desk_1798041630359.jpg';
import imgGroupDinner from '../assets/images/kc_group_dinner_1798041632046.jpg';
import imgRoadtrip from '../assets/images/kc_roadtrip_friends_1798041633007.jpg';
import imgApartment from '../assets/images/kc_apartment_study_1798041630573.jpg';
import imgSharedLedger from '../assets/images/hero_shared_ledger_1795858679656.jpg';

const NAV_ITEMS = [
  { id: 'home', href: '#home', label: 'Home' },
  { id: 'workflows', href: '#workflows', label: 'Use Cases' },
  { id: 'live-ledger', href: '#live-ledger', label: 'Live Ledger' },
  { id: 'guides', href: '#guides', label: 'Guides' },
  { id: 'faq', href: '#faq', label: 'FAQ' },
] as const;

interface MarqueeTile {
  src: string;
  alt: string;
  width: number;
}

const ROW_1_TILES: MarqueeTile[] = [
  { src: imgRoommates, alt: 'Roommates checking shared grocery bills together', width: 340 },
  { src: imgStudents, alt: 'University students reviewing project expenses at a cafe', width: 460 },
  { src: imgReceiptDesk, alt: 'Scanning a restaurant receipt with a smartphone', width: 280 },
  { src: imgGroupDinner, alt: 'Friends laughing over a shared evening meal', width: 420 },
  { src: imgRoadtrip, alt: 'Travelers planning a weekend group trip budget', width: 320 },
  { src: imgSharedLedger, alt: 'Housemates organizing monthly apartment costs', width: 380 },
];

const ROW_2_TILES: MarqueeTile[] = [
  { src: imgGroupDinner, alt: 'Friends dining together before splitting the check', width: 480 },
  { src: imgApartment, alt: 'Tracking household bills at a quiet apartment desk', width: 270 },
  { src: imgRoadtrip, alt: 'Friends organizing road trip fuel and lodging notes', width: 410 },
  { src: imgRoommates, alt: 'Kitchen table check-in for monthly hostel expenses', width: 360 },
  { src: imgReceiptDesk, alt: 'Photographing a paper bill for structured extraction', width: 320 },
  { src: imgStudents, alt: 'Campus group splitting coffee and print costs', width: 440 },
];

const ROW_3_TILES: MarqueeTile[] = [
  { src: imgSharedLedger, alt: 'Reviewing a clear group ledger together', width: 400 },
  { src: imgReceiptDesk, alt: 'Capturing line items from a thermal receipt', width: 300 },
  { src: imgStudents, alt: 'Students collaborating over shared laptops and tabs', width: 380 },
  { src: imgRoadtrip, alt: 'Group planning lodging and travel expenses', width: 450 },
  { src: imgRoommates, alt: 'Flatmates verifying weekly market receipts', width: 320 },
  { src: imgGroupDinner, alt: 'Evening dinner split fairly among friends', width: 360 },
];

const PROOF_STATS = [
  { value: '0.01', suffix: 'Unit', label: 'Exact integer paisa & cent math' },
  { value: '6', suffix: 'ISOs', label: 'PKR, USD, GBP, EUR, AED, SAR' },
  { value: '0', suffix: 'Drift', label: 'Zero-sum audited group balances' },
  { value: 'RS256', suffix: 'Auth', label: 'Token-verified receipt scanner' },
] as const;

const WORKFLOW_CARDS = [
  {
    title: 'Hostel Rooms & Flatmates',
    subtitle: 'Track rent, groceries, gas, and fiber bills',
    meta: 'Equal · Custom Splits',
    image: imgRoommates,
    alt: 'Roommates seated around a dark wooden table checking grocery receipts',
    icon: Building2,
    to: '/register',
  },
  {
    title: 'University Projects & Cafes',
    subtitle: 'Keep semester supplies and shared tabs clear',
    meta: '6 Currencies · Instant Totals',
    image: imgStudents,
    alt: 'University students gathered with laptops at a cafe splitting costs',
    icon: GraduationCap,
    to: '/register',
  },
  {
    title: 'Road Trips & Group Dinners',
    subtitle: 'Settle fuel, stays, and meals in fewest transfers',
    meta: 'Min-Transfer · Audit Log',
    image: imgRoadtrip,
    alt: 'Friends reviewing trip budgets and phone notes together at twilight',
    icon: Compass,
    to: '/register',
  },
] as const;

const LEDGER_GUIDES = [
  {
    title: 'Equal Split Rotation',
    spine: 'Fairness',
    coverTag: 'GUIDE 01',
    coverHeading: 'No Member Absorbs Extra Paisa',
    coverColor: 'from-[#182208] to-[#0B0E05]',
    cta: 'Try Live Splits',
    href: '#live-ledger',
    lightPlatter: false,
  },
  {
    title: 'Custom Share Ledger',
    spine: 'Precision',
    coverTag: 'GUIDE 02',
    coverHeading: 'Exact Line-Item Allocation',
    coverColor: 'from-[#1B1B1B] to-[#0A0A0A]',
    cta: 'Create Group Ledger',
    to: '/register',
    lightPlatter: true,
  },
  {
    title: 'Receipt Scan Review',
    spine: 'Verification',
    coverTag: 'GUIDE 03',
    coverHeading: 'Human Check Before Posting',
    coverColor: 'from-[#15200B] to-[#090C06]',
    cta: 'Inspect Pipeline',
    href: '#receipt-engine',
    lightPlatter: false,
  },
  {
    title: 'Debt Simplification',
    spine: 'Settlement',
    coverTag: 'GUIDE 04',
    coverHeading: 'Fewer Transfers, Zero Confusion',
    coverColor: 'from-[#1E1E1E] to-[#0C0C0C]',
    cta: 'Read FAQ',
    href: '#faq',
    lightPlatter: false,
  },
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    num: '1',
    title: 'Create a Shared Group',
    description:
      'Pick one of six currencies (PKR, USD, GBP, EUR, AED, or SAR) and add roommates or friends by their registered email using SHA-256 directory lookup.',
  },
  {
    num: '2',
    title: 'Log Bills or Scan Receipts',
    description:
      'Split totals equally or enter exact custom shares per person. Upload receipt photos up to 10 MB with automatic client compression and manual review.',
  },
  {
    num: '3',
    title: 'Settle in Fewer Transfers',
    description:
      'Review simplified transfers that cancel exact-opposite balances first. Record pending transfers, then lock them permanently once funds are confirmed.',
  },
] as const;

const SECURITY_CARDS = [
  {
    tag: 'ACCOUNTING',
    title: 'Integer Minor-Unit Arithmetic',
    description:
      'Every amount converts to integer paisa or cents before dividing so floating-point rounding drift never creates or drops money across repeated splits.',
    cta: 'Test the live ledger',
    href: '#live-ledger',
  },
  {
    tag: 'PRIVACY',
    title: 'Group-Scoped Security Rules',
    description:
      'Firestore rules check parent group membership, lock currencies to the group, align split keys, and verify email hashes against the auth token to prevent squatting.',
    cta: 'Start a private group',
    to: '/register',
  },
  {
    tag: 'AUDIT TRAIL',
    title: 'Atomic Writes & Locked Settlements',
    description:
      'Group creation, bills, and settlements commit atomically with activity logs. Paid settlements stay immutable while pending entries await confirmation.',
    cta: 'Read how it works',
    href: '#how-it-works',
  },
] as const;

const FAQ_ITEMS = [
  {
    question: 'Does KhataCircle handle bank transfers or payments directly?',
    answer:
      'No. Members transfer funds outside the app via cash, bank transfer, Raast, SadaPay, or any wallet. KhataCircle calculates the fewest transfers needed and records pending or confirmed paid audit entries.',
  },
  {
    question: 'How does the receipt scanner protect accuracy?',
    answer:
      'Photos are compressed in your browser, validated by magic bytes on the server, and processed through Gemini with a fallback model on high demand. Every extracted merchant, date, currency, and total opens in an editable review form before saving.',
  },
  {
    question: 'Why does KhataCircle use integer minor units instead of decimals?',
    answer:
      'Standard decimal math in browsers produces subtle rounding errors (like 0.1 + 0.2 = 0.30000000000000004). Converting PKR 1,000.00 into 100,000 paisa guarantees every split and balance reconciles strictly to zero.',
  },
  {
    question: 'Can I mix currencies inside the same group?',
    answer:
      'Each group uses one locked currency (PKR, USD, GBP, EUR, AED, or SAR) enforced by both the app and Firestore security rules so balances never mix incompatible amounts. If you scan a receipt in another currency, the form warns you before saving.',
  },
  {
    question: 'Can a paid settlement be reverted later?',
    answer:
      'No. Paid settlements are locked as permanent audit records to keep the group ledger honest. Use Record Pending while waiting for money to clear, and confirm it as paid once both parties agree.',
  },
  {
    question: 'Is my email address exposed to other users?',
    answer:
      'No. Member invitations look up a 64-character lowercase SHA-256 hash of the normalized email in userDirectory, which stores only display name and UID. Listing users or the directory is blocked by security rules.',
  },
] as const;

function MarqueeTileCard({ tile, lazy }: { tile: MarqueeTile; lazy: boolean }) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className="kc-olive-scrim shrink-0 rounded-[28px] h-full border border-hairline"
      style={{ width: `${tile.width}px` }}
    >
      {!failed ? (
        <img
          src={tile.src}
          alt={tile.alt}
          width={tile.width}
          height={280}
          loading={lazy ? 'lazy' : 'eager'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover [filter:saturate(0.9)_brightness(0.82)]"
        />
      ) : (
        <div className="w-full h-full bg-card-raised" />
      )}
    </div>
  );
}

export function LandingPage() {
  const { firebaseUser } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('home');
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  useEffect(() => {
    const ids = NAV_ITEMS.map((item) => item.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-void text-ink flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[70] focus:px-6 focus:py-3.5 focus:bg-lime focus:text-black focus:rounded-[16px] focus:text-[14px] focus:font-semibold"
      >
        Skip to Main Content
      </a>

      {/* Section 1: Floating Logo + Floating Nav Capsule */}
      <Link
        to="/"
        className="fixed top-5 left-5 sm:left-8 z-50 flex items-center gap-2.5 px-2 py-1.5 rounded-[14px] bg-void/70 backdrop-blur-md lg:bg-transparent lg:backdrop-blur-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        <BrandMark />
        <span className="text-[20px] sm:text-[24px] leading-none font-semibold text-ink font-display whitespace-nowrap">
          KhataCircle
        </span>
      </Link>

      <nav
        aria-label="Primary navigation"
        className="hidden lg:flex fixed top-4 right-6 z-50 kc-nav-capsule items-center gap-1 p-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              className={`px-4 py-2.5 rounded-[14px] text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
                isActive
                  ? 'bg-card-raised text-lime'
                  : 'text-ink hover:bg-white/[0.06]'
              }`}
            >
              {item.label}
            </a>
          );
        })}
        <Link
          to={firebaseUser ? '/dashboard' : '/login'}
          className="px-4 py-2.5 rounded-[14px] text-[14px] font-semibold bg-lime text-black hover:bg-lime-hover whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ml-1"
        >
          {firebaseUser ? 'Open Ledger' : 'Sign In'}
        </Link>
      </nav>

      {/* Mobile Floating Hamburger Capsule */}
      <div className="lg:hidden fixed top-4 right-4 z-50 kc-nav-capsule p-1">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="w-11 h-11 inline-flex items-center justify-center rounded-[14px] text-ink hover:bg-white/[0.08] transition-colors cursor-pointer"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="lg:hidden fixed inset-0 z-40 bg-void/95 backdrop-blur-xl pt-24 pb-8 px-6 flex flex-col justify-between"
        >
          <nav className="space-y-2">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-4 text-[22px] font-medium rounded-[16px] transition-colors ${
                  activeSection === item.id
                    ? 'bg-card-raised text-lime'
                    : 'text-ink hover:bg-white/[0.06]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="space-y-3">
            {!firebaseUser && (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className={getButtonClasses('secondary', 'lg', 'w-full')}
              >
                Sign In to Existing Ledger
              </Link>
            )}
            <Link
              to={firebaseUser ? '/dashboard' : '/register'}
              onClick={() => setMobileMenuOpen(false)}
              className={getButtonClasses('primary', 'lg', 'w-full')}
            >
              {firebaseUser ? 'Open Dashboard' : 'Create Free Account'}
            </Link>
          </div>
        </div>
      )}

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {/* Section 2: Full-Bleed Hero With 50/50 Bi-Directional Photo Marquee */}
        <section
          id="home"
          className="glow-bottom-left relative min-h-screen flex flex-col lg:grid lg:grid-cols-2 overflow-hidden"
        >
          <div className="flex flex-col justify-center px-6 sm:px-10 lg:pl-[8vw] lg:pr-12 pt-32 pb-12 lg:py-24 z-10">
            <h1 className="text-[42px] sm:text-[56px] xl:text-[72px] leading-[1.06] font-medium tracking-[-0.02em] text-ink font-display max-w-[14ch]">
              Split Shared Bills. Settle <span className="text-lime">Smarter.</span>
            </h1>
            <p className="mt-6 text-[17px] sm:text-[20px] leading-[1.55] text-muted max-w-[500px]">
              Exact integer math, AI receipt scanning with manual review, and minimum-transfer debt
              simplification for roommates, students, and trips.
            </p>
            <div className="mt-9">
              <Link
                to={firebaseUser ? '/dashboard' : '/register'}
                className="inline-flex items-center justify-center gap-3 h-[64px] px-10 rounded-[16px] bg-white text-black text-[15px] sm:text-[16px] font-medium uppercase tracking-[0.02em] hover:bg-lime hover:-translate-y-0.5 transition-[background-color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-lime whitespace-nowrap"
              >
                {firebaseUser ? 'Open Your Ledger' : 'Create Free Ledger'}
              </Link>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="kc-marquee-zone relative overflow-hidden flex flex-col justify-center gap-[22px] lg:gap-[30px] py-8 lg:py-0 lg:-my-10"
          >
            <div className="kc-marquee-row reverse h-[150px] sm:h-[180px] lg:h-[210px]">
              <div className="kc-marquee-track h-full">
                {[...ROW_1_TILES, ...ROW_1_TILES].map((tile, idx) => (
                  <MarqueeTileCard key={`r1-${idx}`} tile={tile} lazy={false} />
                ))}
              </div>
            </div>

            <div className="kc-marquee-row slow h-[190px] sm:h-[230px] lg:h-[275px]">
              <div className="kc-marquee-track h-full">
                {[...ROW_2_TILES, ...ROW_2_TILES].map((tile, idx) => (
                  <MarqueeTileCard key={`r2-${idx}`} tile={tile} lazy={true} />
                ))}
              </div>
            </div>

            <div className="hidden lg:block kc-marquee-row reverse mid h-[215px]">
              <div className="kc-marquee-track h-full">
                {[...ROW_3_TILES, ...ROW_3_TILES].map((tile, idx) => (
                  <MarqueeTileCard key={`r3-${idx}`} tile={tile} lazy={true} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Proof Strip */}
        <section className="bg-void border-t border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-6 sm:px-10 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x lg:divide-hairline">
            {PROOF_STATS.map((stat) => (
              <div key={stat.label} className="lg:px-8 first:lg:pl-0 last:lg:pr-0">
                <p className="text-[32px] sm:text-[36px] leading-none font-semibold text-ink font-display tabular-nums">
                  {stat.value} <span className="text-lime text-[20px] sm:text-[22px]">{stat.suffix}</span>
                </p>
                <p className="mt-2.5 text-[13px] text-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Use Cases (Large Image Cards) */}
        <section id="workflows" className="glow-bottom-left py-16 sm:py-24">
          <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
            <div className="text-center max-w-[640px] mx-auto mb-12">
              <h2 className="text-[30px] sm:text-[48px] leading-[1.1] font-semibold text-ink font-display">
                Built for <span className="text-lime">Shared Living</span>
              </h2>
              <p className="mt-4 text-[16px] leading-[1.6] text-muted">
                One clear ledger tailored for every group that shares rent, groceries, travel, or
                daily tabs.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {WORKFLOW_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.title}
                    to={card.to}
                    className="group bg-void border border-hairline rounded-[24px] overflow-hidden hover:-translate-y-1 hover:border-hairline-hot transition-[transform,border-color] duration-250 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                  >
                    <div className="kc-olive-scrim aspect-[16/10] relative">
                      <img
                        src={card.image}
                        alt={card.alt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-400 group-hover:scale-[1.03] [filter:saturate(0.9)_brightness(0.84)]"
                      />
                      <span className="kc-chip absolute bottom-3.5 left-3.5 z-10">{card.meta}</span>
                    </div>

                    <div className="p-5 sm:p-6 flex items-center gap-4">
                      <span className="w-14 h-14 rounded-full bg-card-raised border border-hairline flex items-center justify-center shrink-0">
                        <Icon className="w-6 h-6 text-lime" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[19px] sm:text-[20px] leading-[1.25] font-semibold text-ink font-display">
                          {card.title}
                        </h3>
                        <p className="mt-1 text-[14px] text-muted truncate">{card.subtitle}</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 5: Interactive Live Ledger & Receipt Pipeline */}
        <section id="live-ledger" className="bg-void py-16 sm:py-24">
          <div className="max-w-[1240px] mx-auto px-6 sm:px-10 space-y-20">
            <div>
              <div className="text-center max-w-[640px] mx-auto mb-12">
                <h2 className="text-[30px] sm:text-[48px] leading-[1.1] font-semibold text-ink font-display">
                  Try the <span className="text-lime">Live Ledger</span>
                </h2>
                <p className="mt-4 text-[16px] leading-[1.6] text-muted">
                  Switch scenarios, change currencies, toggle members, or add bills to verify
                  integer calculations in real time.
                </p>
              </div>
              <LiveLedgerDemo />
            </div>

            <div id="receipt-engine" className="pt-4">
              <ReceiptPipelineShowcase />
            </div>
          </div>
        </section>

        {/* Section 6: Ledger Essentials (4 3D Book Mockup Cards) */}
        <section id="guides" className="bg-void py-16 sm:py-24 border-t border-hairline">
          <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
            <div className="text-center max-w-[640px] mx-auto mb-12">
              <h2 className="text-[30px] sm:text-[48px] leading-[1.1] font-semibold text-ink font-display">
                Ledger <span className="text-lime">Essentials</span>
              </h2>
              <p className="mt-4 text-[16px] leading-[1.6] text-muted">
                Practical accounting rules built straight into every group, expense, and settlement.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {LEDGER_GUIDES.map((guide) => {
                const buttonClass =
                  'group/btn w-full h-[56px] rounded-[18px] bg-card-raised hover:bg-card-hover text-lime font-semibold text-[16px] inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime';
                return (
                  <div
                    key={guide.title}
                    className="bg-card-alt rounded-[28px] p-6 pb-5 border border-white/[0.05] flex flex-col items-center gap-6"
                  >
                    <h3 className="text-[18px] font-semibold text-ink text-center font-display">
                      {guide.title}
                    </h3>

                    <div className="isolate flex flex-col items-center w-full py-2">
                      <div
                        className={`kc-book relative z-[2] w-[170px] h-[225px] bg-gradient-to-br ${guide.coverColor} border border-hairline-hot/60 p-5 flex flex-col justify-between overflow-hidden`}
                      >
                        <div className="absolute inset-y-0 left-0 w-2.5 bg-black/50" />
                        <span className="relative z-10 text-[10px] font-bold tracking-[0.08em] uppercase text-lime pl-2">
                          {guide.coverTag}
                        </span>
                        <p className="relative z-10 text-[17px] leading-[1.2] font-semibold text-ink font-display pl-2">
                          {guide.coverHeading}
                        </p>
                        <span className="relative z-10 text-[11px] font-medium text-muted pl-2">
                          KhataCircle · {guide.spine}
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className={`kc-platter ${guide.lightPlatter ? 'kc-platter-light' : ''}`}
                      />
                    </div>

                    {'to' in guide ? (
                      <Link to={guide.to} className={buttonClass}>
                        <span className="transition-transform duration-200 group-hover/btn:translate-x-0.5">
                          {guide.cta}
                        </span>
                      </Link>
                    ) : (
                      <a href={guide.href} className={buttonClass}>
                        <span className="transition-transform duration-200 group-hover/btn:translate-x-0.5">
                          {guide.cta}
                        </span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 7: How It Works */}
        <section id="how-it-works" className="bg-surface-alt py-16 sm:py-24 border-t border-hairline">
          <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
            <div className="text-center max-w-[640px] mx-auto mb-12">
              <h2 className="text-[30px] sm:text-[48px] leading-[1.1] font-semibold text-ink font-display">
                How It <span className="text-lime">Works</span>
              </h2>
              <p className="mt-4 text-[16px] leading-[1.6] text-muted">
                Three disciplined steps keep shared rooms, apartments, and trips out of messy chat
                threads.
              </p>
            </div>

            <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
              <div
                aria-hidden="true"
                className="hidden md:block absolute top-[50px] left-[16%] right-[16%] border-t border-dashed border-hairline-strong"
              />
              {HOW_IT_WORKS_STEPS.map((step) => (
                <div key={step.num} className="relative bg-card-alt rounded-[24px] p-7 border border-hairline">
                  <div className="w-11 h-11 rounded-full bg-void border border-hairline-hot text-lime font-semibold text-[16px] flex items-center justify-center mb-5 relative z-10">
                    {step.num}
                  </div>
                  <h3 className="text-[20px] leading-[1.25] font-semibold text-ink font-display">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.65] text-muted">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 8: Accounting & Security Panel (Lime-to-olive gradient heading used ONCE) */}
        <section id="capabilities" className="bg-void py-16 sm:py-24 border-t border-hairline">
          <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
            <div className="kc-panel-gradient p-7 sm:p-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
                <div>
                  <h2 className="text-[34px] sm:text-[52px] leading-[1.08] font-semibold font-display kc-text-gradient max-w-[16ch]">
                    Precision Rules for Every Rupee
                  </h2>
                  <p className="mt-4 text-[17px] leading-[1.55] text-muted max-w-[520px]">
                    Every calculation checks out to zero and every database write passes group
                    membership and audit validation.
                  </p>
                </div>

                <Link
                  to={firebaseUser ? '/dashboard' : '/register'}
                  className={getButtonClasses('primary', 'lg', 'self-start lg:self-auto')}
                >
                  <span>{firebaseUser ? 'Open Dashboard' : 'Create Free Account'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
                {SECURITY_CARDS.map((card) => (
                  <div key={card.title} className="kc-course-card p-7 flex flex-col justify-between gap-6">
                    <div>
                      <span className="kc-chip-lime inline-block">{card.tag}</span>
                      <h3 className="mt-5 text-[22px] sm:text-[24px] leading-[1.25] font-semibold text-ink font-display">
                        {card.title}
                      </h3>
                      <p className="mt-3 text-[15px] leading-[1.6] text-muted">
                        {card.description}
                      </p>
                    </div>

                    {'to' in card ? (
                      <Link
                        to={card.to}
                        className="inline-flex items-center gap-2 text-[15px] font-semibold text-ink hover:text-lime transition-colors"
                      >
                        <span>{card.cta}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </Link>
                    ) : (
                      <a
                        href={card.href}
                        className="inline-flex items-center gap-2 text-[15px] font-semibold text-ink hover:text-lime transition-colors"
                      >
                        <span>{card.cta}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 9: FAQ Accordion */}
        <section id="faq" className="bg-surface-alt py-16 sm:py-24 border-t border-hairline">
          <div className="max-w-[820px] mx-auto px-6 sm:px-10">
            <div className="text-center mb-12">
              <h2 className="text-[30px] sm:text-[48px] leading-[1.1] font-semibold text-ink font-display">
                Frequently <span className="text-lime">Asked</span>
              </h2>
            </div>

            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.question}
                    className="bg-card-alt border border-hairline rounded-[20px] overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-lime"
                    >
                      <span className="text-[16px] sm:text-[17px] font-semibold text-ink font-display">
                        {item.question}
                      </span>
                      <Plus
                        className={`w-5 h-5 text-lime shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-45' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-6 text-[15px] leading-[1.7] text-muted">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 10: Final CTA */}
        <section className="glow-bottom-left py-24 sm:py-32 text-center border-t border-hairline">
          <div className="max-w-[760px] mx-auto px-6 sm:px-10">
            <h2 className="text-[38px] sm:text-[58px] leading-[1.08] font-medium tracking-[-0.02em] text-ink font-display">
              Start splitting <span className="text-lime">without confusion</span>
            </h2>
            <p className="mt-5 text-[17px] sm:text-[19px] leading-[1.55] text-muted max-w-[520px] mx-auto">
              Create your apartment, hostel room, or trip ledger in under a minute and keep every
              rupee transparent.
            </p>
            <div className="mt-9">
              <Link
                to={firebaseUser ? '/dashboard' : '/register'}
                className="inline-flex items-center justify-center gap-3 h-[64px] px-10 rounded-[16px] bg-white text-black text-[15px] sm:text-[16px] font-medium uppercase tracking-[0.02em] hover:bg-lime hover:-translate-y-0.5 transition-[background-color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-lime whitespace-nowrap"
              >
                {firebaseUser ? 'Open Dashboard' : 'Create Free Account'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Section 11: Minimal Dark Footer */}
      <footer className="bg-void border-t border-hairline py-14">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-hairline">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="text-[19px] font-semibold text-ink font-display">KhataCircle</span>
              </div>
              <p className="text-[14px] leading-[1.6] text-muted max-w-[260px]">
                Shared expense ledger and minimum-transfer settlement engine built for exact
                minor-unit math.
              </p>
            </div>

            <div>
              <p className="text-[13px] font-semibold text-ink mb-3">Product</p>
              <ul className="space-y-2.5 text-[14px] text-muted">
                <li>
                  <a href="#workflows" className="hover:text-lime transition-colors">
                    Use Cases
                  </a>
                </li>
                <li>
                  <a href="#live-ledger" className="hover:text-lime transition-colors">
                    Live Ledger
                  </a>
                </li>
                <li>
                  <a href="#receipt-engine" className="hover:text-lime transition-colors">
                    Receipt Engine
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[13px] font-semibold text-ink mb-3">Resources</p>
              <ul className="space-y-2.5 text-[14px] text-muted">
                <li>
                  <a href="#guides" className="hover:text-lime transition-colors">
                    Ledger Essentials
                  </a>
                </li>
                <li>
                  <a href="#capabilities" className="hover:text-lime transition-colors">
                    Security Rules
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-lime transition-colors">
                    FAQ
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-[13px] font-semibold text-ink mb-3">Account</p>
              <ul className="space-y-2.5 text-[14px] text-muted">
                <li>
                  <Link to="/login" className="hover:text-lime transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-lime transition-colors">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link to="/dashboard" className="hover:text-lime transition-colors">
                    Open Workspace
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-faint">
            <p>© 2026 KhataCircle. All rights reserved.</p>
            <p>Integer minor-unit accounting · 6 supported currencies</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
