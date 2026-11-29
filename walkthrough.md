# Security Summary

**Reviewed Files**: 22  
**Issues Resolved**: 4  

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unauthenticated AI Endpoint & Missing Rate Limit | `server.ts` | 57 | `POST /api/receipts/scan` accepted unauthenticated requests and had no per-user request throttling against `GEMINI_API_KEY`. | High | Fixed | Added `verifyFirebaseIdToken` and `checkReceiptScanRateLimit` in `server/firebaseTokenVerifier.ts` and enforced them in `server/receiptScanHandler.ts` (shared by `server.ts` and `api/receipts/scan.ts`). The client now sends `Authorization: Bearer <idToken>` from `ReceiptScannerModal.tsx`. |
| Tracked Project Config & Missing Env Support | `.gitignore`, `src/firebase.ts` | 4 | `firebase-applet-config.json` was not listed in `.gitignore`, and `src/firebase.ts` statically imported it without `VITE_FIREBASE_*` environment variable support for Vercel/GitHub deployments. | Medium | Fixed | Added `firebase-applet-config.json` and `.vercel` to `.gitignore`, added `firebase-applet-config.example.json` + `.env.example` templates without real secrets, and updated `src/firebase.ts` to read `VITE_FIREBASE_*` first with an optional local config fallback. |
| PII in Error Diagnostics | `src/firebase.ts` | 48 | `handleFirestoreError` included `auth.currentUser?.email` inside thrown JSON error strings and console logs. | Low | Fixed | Removed the `email` field from `FirestoreErrorInfo` and diagnostic console output while retaining `userId` and operation context. |
| Missing Defensive HTTP Headers & Server Fingerprint | `server.ts`, `vercel.json` | 50 | Express exposed `X-Powered-By: Express` and neither Express nor Vercel configuration set `X-Content-Type-Options`, `Referrer-Policy`, or `Permissions-Policy`. | Low | Fixed | Disabled `x-powered-by` in `server.ts` and added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` in `server.ts`, `api/*.ts`, and `vercel.json`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server/receiptScanHandler.ts`, `.env.example` | `GEMINI_API_KEY` stays strictly server-side (`process.env`), never prefixed with `VITE_`, and is never exposed to browser bundles or logged. |
| Database Access Control | `firestore.rules` | Every collection enforces `request.auth != null`, group membership checks, immutable audit fields, field allowlists, and integer minor-unit amount bounds. |
| Privacy-Preserving Member Lookup | `src/lib/validation.ts`, `firestore.rules` | Member directory lookups hash normalized emails with SHA-256 (`userDirectory/{emailHash}`), with `allow list: if false` to prevent enumeration. |
| Input Validation & Safe Rendering | `server/receiptScanHandler.ts`, `src/pages/*` | Image MIME type, base64 encoding, and 6 MB size limits are validated server-side; React text bindings escape all user-supplied strings with zero raw HTML injection. |

### Dependency Audit Note
`bun audit` reported 2 transitive advisories in `@grpc/grpc-js@1.9.16` (pulled in by `firebase` > `@firebase/firestore` for Node gRPC transport; not bundled into the browser client and not invoked at runtime by KhataCircle).

---

## PoC Verification

### Unauthenticated Access to `POST /api/receipts/scan`

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication on AI API Route |
| Impact | High |
| Affected File | `server/receiptScanHandler.ts:53` |
| Test Scenario | `POST /api/receipts/scan` with valid base64 receipt payload and no `Authorization` header (or a forged JWT) |

#### How It Was Fixed
Every request to `POST /api/receipts/scan` (both in Express `server.ts` and Vercel Serverless `api/receipts/scan.ts`) now runs `verifyFirebaseIdToken` before reading or processing image data or invoking the Gemini SDK.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `server.ts` (`/api/receipts/scan`) or `api/receipts/scan.ts` without a valid `Bearer` token | Passed to `processReceiptScanRequest` |
| 2 | `verifyFirebaseIdToken` at `server/firebaseTokenVerifier.ts:72` checks `Authorization: Bearer <token>`, fetches Google's official Firebase X.509 public certs, verifies RS256 signature and `aud`/`iss`/`exp`/`sub` claims | Throws `MISSING_TOKEN` / `INVALID_SIGNATURE` / `INVALID_CLAIMS` |
| 3 | `processReceiptScanRequest` at `server/receiptScanHandler.ts:56` catches the error before MIME parsing or `getGeminiClient()` | **Blocked with HTTP 401** |

#### Conclusion
**Fix Verified** — Unauthenticated or forged callers cannot reach the Gemini receipt extraction call or consume API quota.
