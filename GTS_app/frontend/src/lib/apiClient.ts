/**
 * Centralized client-side auth token & header helpers for GTS_app/frontend.
 * Replaces scattered localStorage lookups and duplicated header builders.
 */

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    localStorage.getItem('token') ||
    localStorage.getItem('access_token') ||
    localStorage.getItem('gts_token')
  );
}

/** Returns `{ Authorization: 'Bearer ...' }` when logged in, else `{}`. */
export function getBearerHeader(tokenOverride?: string | null): Record<string, string> {
  const token = tokenOverride !== undefined ? tokenOverride : getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Returns JSON Content-Type (by default) + Bearer Authorization header when logged in. */
export function authHeaders(
  tokenOverride?: string | null,
  json = true
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (json) {
    headers['Content-Type'] = 'application/json';
  }
  const token = tokenOverride !== undefined ? tokenOverride : getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

/** Alias for `authHeaders` — returns JSON Content-Type + Bearer Authorization header. */
export function getAuthJsonHeaders(tokenOverride?: string | null): Record<string, string> {
  return authHeaders(tokenOverride, true);
}
