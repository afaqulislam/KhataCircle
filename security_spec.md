# KhataCircle Firestore Security Specification

## 1. Data Invariants
1. **Owner-Isolated Profiles**: `users/{uid}` is readable and writable strictly by the authenticated owner (`request.auth.uid == uid`). No list queries are permitted on `users`.
2. **Zero-Enumeration Directory**: `userDirectory/{emailHash}` uses the 64-character SHA-256 hex digest of a normalized lowercase email as its document ID and stores only `{ uid, name, updatedAt }` (no email PII). Only single-document `get` is allowed for signed-in users; `list` is forbidden.
3. **Group Membership Master Gate**: All `groups`, `expenses`, `settlements`, and `activities` are readable and writable strictly by verified members of the parent group.
4. **Precision & Currency Integrity**: `amountMinor` on expenses and settlements must be strictly positive integers (`int > 0`) in supported ISO currencies.
5. **Terminal Settlement Lock**: A settlement with `status == 'paid'` cannot revert to `'pending'` or alter `amountMinor`, `fromUserId`, or `toUserId`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must match `request.time` on creation/update, and `createdAt` is immutable after creation.

## 2. Adversarial Payloads ("Dirty Dozen")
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
