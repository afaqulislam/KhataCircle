const TECHNICAL_PATTERNS = [
  'authinfo',
  'operationtype',
  'firebase:',
  'firebaseerror',
  'firestore',
  'users/',
  'userdirectory/',
  'groups/',
  'expenses/',
  'settlements/',
  'activities/',
  'auth/',
  'getaddrinfo',
  'econnrefused',
  'fetch failed',
];

function extractRawMessage(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message || '';
  if (typeof error === 'object' && 'message' in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === 'string') return msg;
  }
  return '';
}

function extractErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code?: unknown }).code || '').toLowerCase();
  }
  return '';
}

function unwrapJsonErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return raw;
  try {
    const parsed = JSON.parse(trimmed) as { error?: unknown; message?: unknown };
    if (typeof parsed.error === 'string' && parsed.error.trim()) {
      return parsed.error;
    }
    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // Ignore invalid JSON and sanitize below
  }
  return '';
}

export function isOfflineOrUnavailableError(error: unknown): boolean {
  const raw = extractRawMessage(error);
  const unwrapped = unwrapJsonErrorMessage(raw) || raw;
  const lower = unwrapped.toLowerCase();
  const code = extractErrorCode(error);

  return (
    code === 'unavailable' ||
    lower.includes('client is offline') ||
    lower.includes('failed to get document because the client is offline') ||
    lower.includes('network-request-failed') ||
    lower.includes("backend didn't respond") ||
    lower.includes('could not reach cloud firestore') ||
    lower.includes('unavailable')
  );
}

export function formatUserFacingError(
  error: unknown,
  fallback = 'Unable to complete this action right now. Please try again.'
): string {
  const raw = extractRawMessage(error).trim();
  if (!raw) return fallback;

  const unwrapped = unwrapJsonErrorMessage(raw).trim();
  const candidate = unwrapped || raw;
  const lower = candidate.toLowerCase();
  const code = extractErrorCode(error);

  // Missing database or disabled backend service
  if (
    lower.includes('does not exist for project') ||
    /database .* does not exist/.test(lower) ||
    lower.includes('firestore api has not been used') ||
    lower.includes('cloud firestore api has not been used')
  ) {
    return 'The group database is not ready yet. Please try again shortly.';
  }

  // Offline / transient connection issues
  if (isOfflineOrUnavailableError(error) || isOfflineOrUnavailableError(candidate)) {
    return 'Unable to reach the ledger service right now. Check your internet connection and try again.';
  }

  if (code === 'failed-precondition' || lower.includes('failed-precondition')) {
    return 'The ledger service could not process this request right now. Please try again.';
  }

  // Firebase Auth errors
  if (lower.includes('auth/operation-not-allowed')) {
    return 'Email and password sign-in is currently unavailable. Please continue with Google Sign-In.';
  }
  if (
    lower.includes('auth/invalid-credential') ||
    lower.includes('auth/wrong-password') ||
    lower.includes('auth/user-not-found')
  ) {
    return 'Invalid email or password. Please check your details and try again.';
  }
  if (lower.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (lower.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (lower.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (lower.includes('auth/unauthorized-domain')) {
    return 'Google Sign-In is unavailable on this domain right now. Please try email sign-in.';
  }
  if (lower.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before completion.';
  }
  if (lower.includes('auth/popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Please allow popups for this site.';
  }
  if (lower.includes('auth/too-many-requests') || lower.includes('resource-exhausted')) {
    return 'Too many attempts right now. Please wait a moment and try again.';
  }

  // Firestore operational errors
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return 'You do not have permission to perform this action in this group.';
  }
  if (lower.includes('unauthenticated') || lower.includes('not authenticated')) {
    return 'Your session expired. Please sign in again.';
  }
  if (lower.includes('deadline-exceeded') || lower.includes('timed out')) {
    return 'The request took too long to complete. Please try again.';
  }
  if (lower.includes('already-exists')) {
    return 'This record already exists.';
  }
  if (lower.includes('not-found')) {
    return 'The requested record could not be found.';
  }

  // Never leak raw JSON objects, stack traces, or internal Firebase identifiers to the UI
  if (raw.startsWith('{') || raw.startsWith('[') || candidate.startsWith('{')) {
    return fallback;
  }
  if (TECHNICAL_PATTERNS.some((pattern) => lower.includes(pattern))) {
    return fallback;
  }

  return candidate;
}
