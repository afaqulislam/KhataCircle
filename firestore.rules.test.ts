/**
 * Firestore Security Rules Verification Specification
 * Covers the adversarial payloads from security_spec.md.
 * Run against the Firebase Emulator Suite when testing locally.
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, description: 'Read another user profile (/users/other_uid)', expected: 'PERMISSION_DENIED' },
  { id: 2, description: 'List /users or /userDirectory', expected: 'PERMISSION_DENIED' },
  { id: 3, description: 'Create user with shadow field isAdmin: true', expected: 'PERMISSION_DENIED' },
  { id: 4, description: 'Spoof createdBy on group creation', expected: 'PERMISSION_DENIED' },
  { id: 5, description: 'Blanket list query on /groups without memberIds filter', expected: 'PERMISSION_DENIED' },
  { id: 6, description: 'Non-member creates expense in group', expected: 'PERMISSION_DENIED' },
  { id: 7, description: 'Float or negative amountMinor on expense', expected: 'PERMISSION_DENIED' },
  { id: 8, description: 'Non-creator member removes another member from group', expected: 'PERMISSION_DENIED' },
  { id: 9, description: 'Oversized title (>160 chars) or invalid document ID', expected: 'PERMISSION_DENIED' },
  { id: 10, description: 'Self-settlement where fromUserId == toUserId', expected: 'PERMISSION_DENIED' },
  { id: 11, description: 'Revert paid settlement to pending or mutate amountMinor', expected: 'PERMISSION_DENIED' },
  { id: 12, description: 'Mutate or delete immutable activity log entry', expected: 'PERMISSION_DENIED' },
  { id: 13, description: 'Create or overwrite /userDirectory/{otherEmailHash} not matching auth token email SHA-256', expected: 'PERMISSION_DENIED' },
  { id: 14, description: 'Create expense or settlement with currency differing from parent group currency', expected: 'PERMISSION_DENIED' },
  { id: 15, description: 'Create expense whose splits map keys do not match participantIds', expected: 'PERMISSION_DENIED' },
  { id: 16, description: 'Uninvolved third-party member creates a settlement directly in paid status', expected: 'PERMISSION_DENIED' },
] as const;
