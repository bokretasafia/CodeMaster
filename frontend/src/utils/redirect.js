const AUTH_PATHS = new Set(['/login', '/signup', '/forgot-password', '/reset-password']);

/** Only follow same-app paths after signing in, and never bounce back to an auth screen. */
export function safeDestination(from, fallback = '/dashboard') {
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//') || from.startsWith('/\\')) return fallback;
  const path = from.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (AUTH_PATHS.has(path)) return fallback;
  return from;
}
