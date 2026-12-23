<div align="center">

<a href="https://khata-circle-aui.vercel.app/">
  <img src="./public/favicon.svg" alt="KhataCircle Logo" width="84" height="84" />
</a>

# KhataCircle

**Split Expenses. Settle Smarter.**

An auditable shared-expense ledger for university students, hostel residents, roommates, and friend groups — engineered with integer minor-unit math, minimum-transfer debt simplification, and human-verified AI receipt scanning.

<p>
  <a href="https://khata-circle-aui.vercel.app/">
    <img src="https://img.shields.io/badge/Live_Demo-khata--circle--aui.vercel.app-BFF010?style=for-the-badge&logo=vercel&logoColor=000000&labelColor=0A0A0A" alt="Live Demo" />
  </a>
  <a href="https://github.com/afaqulislam/KhataCircle">
    <img src="https://img.shields.io/badge/Repository-GitHub-FFFFFF?style=for-the-badge&logo=github&logoColor=FFFFFF&labelColor=0A0A0A" alt="GitHub Repository" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/Build_City_Hackathon-GDG_on_Campus_COMSATS_Lahore-BFF010?style=flat-square&logo=google&logoColor=000000&labelColor=111010" alt="Build City Hackathon - GDG on Campus COMSATS Lahore" />
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-111010?style=flat-square&logo=react&logoColor=BFF010" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-111010?style=flat-square&logo=typescript&logoColor=BFF010" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-111010?style=flat-square&logo=tailwindcss&logoColor=BFF010" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Firebase-Auth_%26_Firestore-111010?style=flat-square&logo=firebase&logoColor=BFF010" alt="Firebase" />
  <img src="https://img.shields.io/badge/Gemini-Receipt_Vision-111010?style=flat-square&logo=googlegemini&logoColor=BFF010" alt="Gemini" />
  <img src="https://img.shields.io/badge/Node.js-22.x-111010?style=flat-square&logo=nodedotjs&logoColor=BFF010" alt="Node.js 22.x" />
</p>

<p>
  <a href="#the-problem">The Problem</a> &middot;
  <a href="#our-solution">Our Solution</a> &middot;
  <a href="#core-features">Core Features</a> &middot;
  <a href="#how-it-works">How It Works</a> &middot;
  <a href="#tech-stack">Tech Stack</a> &middot;
  <a href="#local-development">Local Setup</a> &middot;
  <a href="#deployment">Deployment</a>
</p>

</div>

---

> **Built for the Build City Hackathon**, organized by **Google Developer Groups on Campus, COMSATS Lahore**.

---

## The Problem

University students, hostel residents, roommates, and small friend groups share everyday costs — groceries, electricity, internet bills, hostel mess dues, and group trips. Today, most groups track these manually in scattered WhatsApp chats, paper notebooks, or quick spreadsheets, which causes four recurring problems:

1. **Fragmented records & lost receipts** — nobody has one clear history of who paid for what, when, or how much each person owes.
2. **Rounding errors in splits** — dividing amounts like `PKR 1,000` among 3 people with standard floating-point math loses paisa/cents and creates awkward mismatches over time.
3. **Too many back-and-forth payments** — when everyone pays everyone else separately, settling a single month takes a messy web of transfers instead of a few simple ones.
4. **Slow manual data entry & disputes** — typing long receipts by hand leads to mistakes, and editing past records without an audit trail breaks trust inside the group.

---

## Our Solution

**KhataCircle** turns chaotic group expense tracking into one transparent, auditable, shared ledger:

- **One shared source of truth** — every group tracks its own currency (`PKR`, `USD`, `GBP`, `EUR`, `AED`, `SAR`), members, expenses, pending/paid settlements, and activity log in real time.
- **Exact integer minor-unit math** — all money is stored and split in integer minor units (paisa / cents) with deterministic remainder rotation so balances always reconcile to zero with **zero rounding drift**.
- **Minimum-transfer settlements** — exact-opposite debt cancellation followed by greedy debtor/creditor matching collapses messy group IOUs into at most `N − 1` clear payments, with duplicate-pending warnings and permanent paid audit entries.
- **Human-verified AI receipt scanning** — upload a receipt photo to extract merchant, date, total, currency, and line items through server-side Gemini extraction (with client compression, magic-byte validation, anti-bot rate limits, and duplicate-image caching). Users always review and confirm extracted details before anything is saved.
- **Atomic accountability** — Firestore `writeBatch` / `runTransaction` writes commit every expense and settlement together with its immutable activity log entry, keeping balances accurate even across offline reconnects.

---

## Core Features

| Area | What KhataCircle Delivers |
|---|---|
| **Exact Minor-Unit Engine** | Supports `PKR`, `USD`, `GBP`, `EUR`, `AED`, and `SAR`. Parses comma-grouped amounts (e.g. `1,250.50`) directly into integer minor units with zero floating-point error. |
| **Equal & Custom Splits** | **Equal splits** distribute remainders deterministically with a per-bill `rotationSeed` so extra minor units never land on the same person every time. **Custom splits** deduplicate participants and enforce exact total reconciliation. |
| **Smart Settlement Engine** | Cancels exact-opposite debt pairs before greedy debtor/creditor matching to minimize transfers (`<= N − 1`). Supports **Pending** and **Paid** states, warns against duplicate pending pairs, and locks paid records as immutable audit entries. |
| **AI Receipt Scanning** | Accepts `JPG`, `PNG`, `WebP`, and `HEIC`/`HEIF` up to 10 MB with client-side resizing/compression (`~3 MB` binary cap). Validates magic bytes server-side, extracts structured fields via Gemini (`gemini-4-hydrogen` → `gemini-3.1-flash-lite` fallback), flags calendar/currency mismatches, requires explicit user review, and protects quota with multi-layer rate limiting and duplicate-image caching. |
| **Atomic Sync & Offline Resilience** | Commits writes and activity logs together via `writeBatch` / `runTransaction`. Uses Firestore `persistentLocalCache` + `persistentMultipleTabManager` with graceful memory fallback and automatic profile sync retry when reconnecting. |
| **Analytics & Unified History** | Currency-consistent dashboard KPIs, category breakdowns, interactive daily spending timelines, and a searchable, timezone-accurate local-date history log across expenses, settlements, and audit events. |
| **Auth & Account Recovery** | Google Sign-In, Email/Password registration and login, and inline password reset via Firebase Authentication. |
| **Hardened Security Model** | Strict `firestore.rules` enforce membership boundaries, `getAfter` atomic creation checks, parent-group currency locking, `splits` key alignment, anti-squatting email-hash lookup (`hashing.sha256`), and immutable audit logs. |

---

## How It Works

```mermaid
flowchart LR
    A["Expense or Receipt Photo"] --> B{"Input Path"}
    B -->|Manual Entry| C["Minor-Unit Split Engine"]
    B -->|Receipt Upload| D["Client Compression<br/>+ POST /api/receipts/scan"]
    D --> E["RS256 Token Check<br/>& Magic-Byte Validation"]
    E --> Q["Anti-Bot Quota Guard<br/>(IP · User · Global · SHA-256 Cache)"]
    Q --> F["Gemini Extraction<br/>+ Human Verification"]
    F --> C
    C --> G["Atomic Firestore Batch<br/>(Ledger + Audit Log)"]
    G --> H["Net Balance Reconciliation<br/>(Zero-Sum Verified)"]
    H --> I["Minimum-Transfer<br/>Settlement Plan"]
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7 |
| **Design System** | Custom dark **Black, Glow, Lime** palette (`#000000` void, `#111010` surfaces, `#BFF010` accent), `Plus Jakarta Sans`, Lucide Icons, Motion |
| **API & Runtime** | Express (`server.ts`) for local/Node hosting & Vercel Serverless Functions (`api/*`) |
| **Database & Auth** | Firebase Authentication & Cloud Firestore (multi-tab persistent cache) |
| **AI Extraction** | Google Gemini via `@google/genai` (strictly server-side) |
| **Testing & Quality** | Node Test Runner (`tsx --test`), TypeScript (`tsc --noEmit`), ESLint Firestore Security Rules |

---

## Project Structure

```text
.
├── api/                         # Vercel Serverless Function endpoints
│   ├── health.ts                # GET /api/health
│   └── receipts/scan.ts         # POST /api/receipts/scan (authenticated)
├── public/                      # Static assets (favicon.svg, manifest, robots.txt)
├── server/                      # Shared backend modules (Express & Vercel)
│   ├── firebaseTokenVerifier.ts # RS256 Firebase ID token verification (uid + emailVerified)
│   ├── receiptQuota.ts          # Multi-tier quota guard, cooldown, lock, cache & Upstash Redis
│   └── receiptScanHandler.ts    # Magic-byte validation, timeouts, & Gemini extraction
├── src/
│   ├── assets/images/           # Optimized editorial photography assets
│   ├── components/              # App shell, landing demos, charts, forms, scanner modal, UI primitives
│   ├── contexts/                # AuthContext (offline retry & reset) & DataContext
│   ├── hooks/                   # Accessible modal/focus management hooks
│   ├── lib/                     # Minor-unit finance engine, validation, errors, image compression
│   ├── pages/                   # Landing, Auth, Dashboard, Groups, Expenses, Settlements, History, Account
│   ├── services/                # Atomic Firestore CRUD & real-time subscription layer
│   └── types/                   # Shared TypeScript domain interfaces
├── tests/
│   ├── finance.test.ts          # Minor-unit splits, balances, and debt simplification tests
│   ├── receiptQuota.test.ts     # Pre-auth IP, cooldown, lock, user/IP/global cap & cache tests
│   └── validation.test.ts       # Calendar date, local ISO formatting, email, and currency tests
├── firestore.rules              # Production Firestore security rules
├── firestore.rules.test.ts      # Adversarial security rules specification (16 cases)
├── security_spec.md             # Security invariants & adversarial payload spec
├── firebase-blueprint.json      # Firestore schema blueprint
├── server.ts                    # Express server + Vite dev middleware entry point
├── vercel.json                  # Vercel build, SPA routing rewrites, and security headers
├── .env.example                 # Environment variable template (no secrets)
└── firebase-applet-config.example.json
```

---

## Local Development

### 1. Prerequisites

- **Node.js** `22.x` (matching `package.json` `engines`)
- A **Firebase** project with **Authentication** (Email/Password and/or Google) and **Cloud Firestore** enabled
- A **Gemini API key** for server-side receipt scanning

### 2. Install & Configure

```bash
git clone https://github.com/afaqulislam/KhataCircle.git
cd KhataCircle
npm install
cp .env.example .env
```

Fill in `.env` using the variables below:

| Variable | Scope | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Server only | Gemini API key used by `POST /api/receipts/scan` |
| `FIREBASE_PROJECT_ID` | Server only | Firebase project ID for verifying RS256 ID tokens |
| `APP_URL` | Server only | Base URL of the deployed application |
| `VITE_FIREBASE_API_KEY` | Client | Firebase Web SDK API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | Firebase Auth domain (`<project>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Client | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Client | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Client | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Client | Firebase web app ID |
| `VITE_FIREBASE_FIRESTORE_DATABASE_ID` | Client | Firestore database ID (`(default)` or your named database ID) |
| `RECEIPT_SCAN_*` *(optional)* | Server only | Override default cooldown & hourly/daily caps (see `.env.example`) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` *(optional)* | Server only | Enable shared distributed rate limits across concurrent Vercel instances |

> **Security:** `.env*` (except `.env.example`) and `firebase-applet-config.json` are ignored by Git. Never prefix server secrets like `GEMINI_API_KEY` or `UPSTASH_REDIS_REST_TOKEN` with `VITE_`.

### 3. Run Locally

```bash
npm run dev
```

The frontend and API server run together at `http://localhost:3000`.

---

## Verification & Testing

Run the full verification suite before pushing:

```bash
npm run lint                                                    # Type-check client & server
npx tsc -p api/tsconfig.json --noEmit                           # Type-check Vercel API routes
npm run build                                                   # Production Vite build
npx tsx --test tests/finance.test.ts tests/validation.test.ts tests/receiptQuota.test.ts  # Unit tests (16 cases)
npx eslint firestore.rules                                                                # Security rules lint
```

---

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check returning `{ "status": "ok", "service": "KhataCircle" }` |
| `POST` | `/api/receipts/scan` | `Bearer <Firebase ID Token>` | Enforces pre-auth IP rate limiting, JSON & magic-byte validation (`<= ~3.2 MB` binary), SHA-256 duplicate caching, cooldown/concurrency lock, and tiered quotas (`X-RateLimit-Remaining-Daily`, `Retry-After`) before calling Gemini with model fallback |

---

## Security & Architecture Notes

- **Zero Client Secrets:** `GEMINI_API_KEY` never ships to the browser; all receipt extraction routes through `/api/receipts/scan` after RS256 Firebase ID token verification.
- **Anti-Bot & Quota Protection:** Default server limits run automatically with zero extra setup — **10s cooldown**, **1 active scan per user**, **6/hr & 15/day** (verified accounts), **2/hr & 3/day** (unverified accounts), **15/hr & 40/day** per network IP, **60/hr & 200/day** global app-wide cap, and a **1-hour per-user SHA-256 duplicate-image cache**. Set `RECEIPT_SCAN_REQUIRE_VERIFIED_EMAIL=true` to require verified emails, or add `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` for shared counters across multiple Vercel serverless instances.
- **Firestore Rule Limits:** Because Firestore security rules cannot iterate arbitrary map values to sum `splits`, exact total reconciliation is enforced in `src/lib/finance.ts` and verified by unit tests.

---

## Deployment

### Vercel

1. Import the repository into **Vercel** (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist` — preconfigured in `vercel.json`).
2. Add all variables from `.env.example` under **Project Settings → Environment Variables**.
3. If your project uses a named Firestore database instead of `(default)`, set `VITE_FIREBASE_FIRESTORE_DATABASE_ID` to that exact ID.
4. Deploy — `/api/health` and `/api/receipts/scan` automatically deploy as serverless functions, and client routes resolve via the SPA rewrite in `vercel.json`.
5. Add your production domain to **Firebase Console → Authentication → Settings → Authorized domains** for Google Sign-In.
6. Push updated Firestore rules to match the application:
   ```bash
   firebase deploy --only firestore:rules
   ```

---

<div align="center">

<img src="./public/favicon.svg" alt="KhataCircle" width="28" height="28" />

**KhataCircle** — Built for transparent shared living at the **Build City Hackathon** (Google Developer Groups on Campus, COMSATS Lahore).

[Live App](https://khata-circle-aui.vercel.app/) &middot; [GitHub Repository](https://github.com/afaqulislam/KhataCircle) &middot; [Security Spec](./security_spec.md)

</div>
