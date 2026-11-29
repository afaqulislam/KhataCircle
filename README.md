# KhataCircle

**Split Expenses. Settle Smarter.**

KhataCircle is a shared expense management and smart settlement web application built for university students, hostel residents, roommates, and friend groups. It replaces scattered chat threads and manual spreadsheets with an auditable group ledger, integer minor-unit accounting, minimum-transfer debt simplification, and server-verified AI receipt scanning.

---

## Key Capabilities

- **Exact Minor-Unit Financial Math**
  - Converts major currency strings into integer minor units (paisa / cents) to eliminate floating-point rounding drift.
  - Supports **Equal Splits** (with deterministic remainder distribution so splits always sum to the exact bill total) and **Custom Splits** (enforcing exact sum validation).
- **Minimum-Transfer Debt Simplification**
  - Computes net member balances across expenses and settlements, then simplifies debts into the minimum number of transfers required to settle each group.
  - Supports recording **Pending** and **Paid** settlements with immutable audit trail logging.
- **AI Receipt Scanning with Human Review**
  - Extracts merchant name, date, currency, total amount, and line items from uploaded receipt photos (`JPG`, `PNG`, `WebP`) via a server-side Gemini integration.
  - Includes an interactive verification form so users always review and confirm extracted numbers before posting to the ledger.
- **Spending Analytics & Unified Ledger History**
  - Visualizes category breakdowns and expense timelines alongside a filterable transaction stream across expenses, settlements, and group activity logs.
- **Privacy & Security Architecture**
  - Firebase Authentication (Google Sign-In and Email/Password) paired with strict `firestore.rules` enforcing group membership, immutable ownership fields, field allowlists, and integer amount bounds.
  - Privacy-preserving member lookup via SHA-256 hashed email directory keys (`userDirectory/{emailHash}`), blocking user enumeration.
  - Server-side RS256 Firebase ID token verification and per-user rate limiting on `POST /api/receipts/scan`, keeping `GEMINI_API_KEY` strictly off the client.
  - Defensive HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) configured for both Express and Vercel.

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
│   └── receiptScanHandler.ts    # Receipt validation & Gemini structured extraction
├── src/
│   ├── components/              # Layout shell, charts, forms, modals, and UI primitives
│   ├── contexts/                # AuthContext and real-time Firestore DataContext
│   ├── hooks/                   # Accessible modal/focus management hooks
│   ├── lib/                     # Minor-unit finance engine & input validation helpers
│   ├── pages/                   # Landing, Auth, Dashboard, Groups, Expenses, Settlements, History, Account
│   ├── services/                # Firestore CRUD & real-time subscription layer
│   └── types/                   # Shared TypeScript domain interfaces
├── tests/
│   └── finance.test.ts          # Unit tests for minor-unit splits, balances, and debt simplification
├── firestore.rules              # Production Firestore security rules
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
| `VITE_FIREBASE_FIRESTORE_DATABASE_ID` | Client | Firestore database ID (use `(default)` for standard projects) |

> **Security Note:** `.env*` (except `.env.example`) and `firebase-applet-config.json` are excluded in `.gitignore`. Never commit real API keys or local environment files to Git.

### 4. Start the Development Server

```bash
npm run dev
```

The application and API server run together on `http://localhost:3000`.

---

## Verification & Testing

Run type checking, production build, financial unit tests, and Firestore security rules linting:

```bash
npm run lint
npm run build
npx tsx --test tests/finance.test.ts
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
3. Deploy the project. API routes under `/api/health` and `/api/receipts/scan` automatically deploy as Vercel Serverless Functions, and all client routes resolve through the SPA rewrite in `vercel.json`.
4. Add your production Vercel domain (e.g. `your-project.vercel.app`) to **Firebase Console -> Authentication -> Settings -> Authorized domains** so Google Sign-In works in production.
5. Deploy `firestore.rules` to your Firebase project so database rules match the application schema:
   ```bash
   firebase deploy --only firestore:rules
   ```

---

## API Endpoints

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `GET` | `/api/health` | No | Service health check returning `{ "status": "ok", "service": "KhataCircle" }` |
| `POST` | `/api/receipts/scan` | Yes (`Bearer <Firebase ID Token>`) | Validates image payload (`<= 6 MB`), enforces per-user rate limiting, and extracts structured receipt fields via Gemini |
