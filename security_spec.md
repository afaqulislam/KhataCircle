# KhataCircle Firestore Security Specification

## 1. Data Invariants
1. **Owner-Isolated Profiles**: `users/{uid}` is readable and writable strictly by the authenticated owner (`request.auth.uid == uid`). No list queries are permitted on `users`.
2. **Zero-Enumeration & Anti-Squatting Directory**: `userDirectory/{emailHash}` uses the 64-character lowercase SHA-256 hex digest of a normalized email as its document ID and stores only `{ uid, name, updatedAt }` (no email PII). Writes verify `hashing.sha256(request.auth.token.email.trim().lower()).toHexString().lower() == emailHash` so users can only register or update their own email hash. Only single-document `get` is allowed for signed-in users; `list` is forbidden.
3. **Group Membership Master Gate**: All `groups`, `expenses`, `settlements`, and `activities` are readable and writable strictly by verified members of the parent group. `activities` creation uses `existsAfter`/`getAfter` so atomic `writeBatch` group creation and audit logging succeed together.
4. **Precision, Split Alignment & Currency Integrity**:
   - `amountMinor` on expenses and settlements must be strictly positive integers (`int > 0`) in supported ISO currencies (`PKR`, `USD`, `EUR`, `GBP`, `AED`, `SAR`).
   - New expenses and settlements must match the parent group's `currency`.
   - Expense `splits` map keys must match `participantIds` exactly (`hasAll` and `hasOnly`).
   - *Rule-Engine Limitation*: Firestore Security Rules cannot iterate over arbitrary map values to sum `splits`, so exact total reconciliation is validated in the client finance engine (`validateCustomSplits` / `computeEqualSplits`) and covered by automated unit tests.
5. **Settlement Involvement & Terminal Lock**:
   - Creating a settlement directly with `status == 'paid'` is restricted to `fromUserId`, `toUserId`, or the group's `createdBy`. Other members may only record `'pending'` settlements.
   - A settlement with `status == 'paid'` cannot revert to `'pending'` or alter `amountMinor`, `fromUserId`, or `toUserId`.
   - Pending settlements may only be marked `'paid'` by `fromUserId`, `toUserId`, `recordedBy`, or the group's `createdBy`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must match `request.time` on creation/update, and `createdAt` is immutable after creation.

## 2. Adversarial Payloads
1. Reading `users/other_uid` as `user_a` -> `PERMISSION_DENIED`.
2. Listing `users` or `userDirectory` collection -> `PERMISSION_DENIED`.
3. Creating `users/user_a` with a shadow field `isAdmin: true` -> `PERMISSION_DENIED`.
4. Creating `groups/g1` with `createdBy: "user_b"` while authenticated as `user_a` -> `PERMISSION_DENIED`.
5. Listing `groups` without `where('memberIds', 'array-contains', uid)` -> `PERMISSION_DENIED`.
6. Non-member reading or creating an expense in `groups/g1` -> `PERMISSION_DENIED`.
7. Creating an expense with `amountMinor: 12.5` (float) or `amountMinor: -500` -> `PERMISSION_DENIED`.
8. Non-creator member removing an existing member from `groups/g1` -> `PERMISSION_DENIED`.
9. Updating an expense with an oversized `1MB` title or invalid `id` path -> `PERMISSION_DENIED`.
10. Creating a settlement where `fromUserId == toUserId` -> `PERMISSION_DENIED`.
11. Reverting a `'paid'` settlement back to `'pending'` or modifying its `amountMinor` -> `PERMISSION_DENIED`.
12. Deleting or mutating `activities/{activityId}` summary or actor -> `PERMISSION_DENIED`.
13. Creating or updating `userDirectory/{otherEmailHash}` that does not match `sha256(request.auth.token.email.trim().lower())` -> `PERMISSION_DENIED`.
14. Creating an expense or settlement with a `currency` differing from the parent group's `currency` -> `PERMISSION_DENIED`.
15. Creating an expense whose `splits` map keys do not match `participantIds` -> `PERMISSION_DENIED`.
16. Creating a `'paid'` settlement as a group member who is neither `fromUserId`, `toUserId`, nor the group's `createdBy` -> `PERMISSION_DENIED`.
