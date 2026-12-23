# KhataCircle

**Split Expenses. Settle Smarter.**

KhataCircle is a shared expense management and smart settlement web application built for university students, hostel residents, roommates, and friend groups. It replaces scattered chat threads and manual spreadsheets with an auditable group ledger, integer minor-unit accounting, minimum-transfer debt simplification, and server-verified AI receipt scanning.

---

## Key Capabilities

- **Exact Minor-Unit Financial Math across 6 Currencies (`PKR`, `USD`, `GBP`, `EUR`, `AED`, `SAR`)**
  - Converts major currency strings (including comma thousands separators like `1,250.50`) into integer minor units (paisa / cents) to eliminate floating-point rounding drift.
  - Supports **Equal Splits** (with deterministic remainder rotation across bills so extra minor units do not always land on the first member) and **Custom Splits** (deduplicated participants with exact sum validation).
- **Minimum-Transfer Debt Simplification**
  - Computes net member balances across expenses and paid settlements, uses exact-opposite pair matching followed by greedy matching to minimize transfers (`<= N - 1`), and warns when a pending settlement already exists for the same pair.
  - Supports **Pending** and **Paid** settlements with atomic audit logging. Paid settlements are locked as permanent audit entries.
- **Atomic Firestore Ledger Operations & Offline Resilience**
  - Primary writes (group creation, expense creation/deletion, settlement recording/confirmation) commit together with their audit activity logs using Firestore `writeBatch` / `runTransaction`.
  - Enables multi-tab persistent local caching (`persistentLocalCache` + `persistentMultipleTabManager`) with graceful fallback to memory cache and automatic profile sync retry when returning online.
- **AI Receipt Scanning with Client Compression & Human Review**
  - Supports `JPG`, `PNG`, `WebP`, and `HEIC`/`HEIF` photos up to 10 MB, automatically resizing/compressing on the client to keep uploads safely under serverless request body limits (`~3 MB` binary / `~4.5 MB` JSON).
  - Validates image magic bytes, enforces per-attempt model timeouts with fallback (`gemini-4-hydrogen` -> `gemini-3.1-flash-lite`), verifies calendar dates, warns on currency mismatches against the target group, and requires user confirmation before saving.
- **Authentication, Analytics & Unified Ledger History**
  - Supports Google Sign-In, Email/Password sign-up/sign-in, and inline **Password Reset** emails via Firebase Authentication.
  - Visualizes category breakdowns and expense timelines alongside a currency-consistent dashboard feed and timezone-accurate local-date history log.
- **Privacy & Security Architecture**
  - Strict `firestore.rules` enforce group membership, `getAfter` atomic creation checks, parent-group currency locking, `splits` key alignment with `participantIds`, anti-squatting email-hash verification (`hashing.sha256` against the auth token email), paid settlement involvement checks, and immutable audit logs.
  - *Note on Firestore Rules*: Rules cannot iterate arbitrary map values to sum `splits`, so exact total reconciliation is enforced by the client finance engine and covered by unit tests.
  - Server-side RS256 Firebase ID token verification and per-user rate limiting on `POST /api/receipts/scan`, keeping `GEMINI_API_KEY` strictly off the client.
  - *Note on Serverless Rate Limiting*: The built-in rate limiter uses an in-memory `Map`, which is scoped per serverless instance on Vercel. For strict global quotas across concurrent instances, back it with a shared store such as Redis or Firestore.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7 |
| UI & Motion | Lucide Icons, Motion, Inter Display typography |
| Backend / API | Express (`server.ts`) for local/Node hosting & Vercel Serverless Functions (`api/*`) |
| Database & Auth | Firebase Authentication & Cloud Firestore |
| AI Integration | Google Gemini (`@google/genai`) |
| Verification | Node Test Runner (`tsx --test`), TypeScript (`tsc --noEmit`), ESLint Firestore Security Rules |

---

## Architecture & Project Structure

```text
.
├── api/                         # Vercel Serverless Function endpoints
│   ├── health.ts                # GET /api/health
│   └── receipts/scan.ts         # POST /api/receipts/scan (authenticated)
├── public/                      # Static public assets (favicon, manifest, robots.txt)
├── server/                      # Shared server-side modules (used by Express & Vercel)
│   ├── firebaseTokenVerifier.ts # RS256 Firebase ID token verification & rate limiter
│   └── receiptScanHandler.ts    # Magic-byte validation, timeouts, & Gemini extraction
├── src/
│   ├── components/              # Layout shell, charts, forms, modals, and UI primitives
│   ├── contexts/                # AuthContext (with offline retry/reset) & DataContext
│   ├── hooks/                   # Accessible modal/focus management hooks
│   ├── lib/                     # Minor-unit finance engine, validation, errors, image compression
│   ├── pages/                   # Landing, Auth, Dashboard, Groups, Expenses, Settlements, History, Account
│   ├── services/                # Atomic Firestore CRUD & real-time subscription layer
│   └── types/                   # Shared TypeScript domain interfaces
├── tests/
│   ├── finance.test.ts          # Unit tests for minor-unit splits, balances, and debt simplification
│   └── validation.test.ts       # Unit tests for calendar dates, local formatting, email, and currencies
├── firestore.rules              # Production Firestore security rules
├── firestore.rules.test.ts      # Adversarial security rules specification (16 cases)
├── security_spec.md             # Security invariants and adversarial payload spec
├── firebase-blueprint.json      # Firestore schema blueprint
├── server.ts                    # Express server + Vite middleware entry point
├── vercel.json                  # Vercel build, SPA routing rewrites, and security headers
├── .env.example                 # Environment variable template (no secrets)
└── firebase-applet-config.example.json
```

---

## Local Development

### 1. Prerequisites

- **Node.js** `>= 20.0.0`
- A **Firebase** project with **Authentication** (Email/Password and/or Google provider) and **Cloud Firestore** enabled
- A **Gemini API key** for server-side receipt scanning

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and populate your values:

```bash
cp .env.example .env
```

| Variable | Scope | Description |
|---|---|---|
| `GEMINI_API_KEY` | Server only | Gemini API key for `POST /api/receipts/scan` |
| `FIREBASE_PROJECT_ID` | Server only | Firebase project ID used to verify incoming ID tokens |
| `APP_URL` | Server only | Base URL of the deployed application |
| `VITE_FIREBASE_API_KEY` | Client | Firebase Web SDK API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | Firebase Auth domain (`<project>.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Client | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Client | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Client | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Client | Firebase web app ID |
| `VITE_FIREBASE_FIRESTORE_DATABASE_ID` | Client | Firestore database ID (use `(default)` for standard projects, or your named database ID if provisioned separately) |

> **Security Note:** `.env*` (except `.env.example`) and `firebase-applet-config.json` are excluded in `.gitignore`. Never commit real API keys or local environment files to Git.

### 4. Start the Development Server

```bash
npm run dev
```

The application and API server run together on `http://localhost:3000`.

---

## Verification & Testing

Run type checking, API type checking, production build, unit tests, and Firestore security rules linting:

```bash
npm run lint
npx tsc -p api/tsconfig.json --noEmit
npm run build
npx tsx --test tests/finance.test.ts tests/validation.test.ts
npx eslint firestore.rules
```

---

## GitHub & Vercel Deployment

### Push Safely to GitHub

Verify no local `.env` or Firebase config credentials are tracked before pushing:

```bash
git status
git commit -m "Release KhataCircle"
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### Deploy to Vercel

1. Import your GitHub repository in **Vercel** (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist` — preconfigured in `vercel.json`).
2. Add all variables from `.env.example` (`GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_*`) under **Vercel -> Project Settings -> Environment Variables**.
3. If your Firebase project uses a named Firestore database instead of `(default)`, set `VITE_FIREBASE_FIRESTORE_DATABASE_ID` to that exact database ID.
4. Deploy the project. API routes under `/api/health` and `/api/receipts/scan` automatically deploy as Vercel Serverless Functions, and all client routes resolve through the SPA rewrite in `vercel.json`.
5. Add your production Vercel domain (e.g. `your-project.vercel.app`) to **Firebase Console -> Authentication -> Settings -> Authorized domains** so Google Sign-In works in production.
6. Deploy updated `firestore.rules` to your Firebase project so server rules match the application:
   ```bash
   firebase deploy --only firestore:rules
   ```

---

## API Endpoints

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `GET` | `/api/health` | No | Service health check returning `{ "status": "ok", "service": "KhataCircle" }` |
| `POST` | `/api/receipts/scan` | Yes (`Bearer <Firebase ID Token>`) | Validates image encoding & magic bytes (`<= ~3.2 MB` decoded binary to stay under Vercel's `~4.5 MB` JSON cap), enforces per-instance rate limiting, and extracts structured receipt fields via Gemini with fallback |
