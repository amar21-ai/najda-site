// ================================================================
// SUPABASE — client + REST wrapper
//
// We use the official @supabase/supabase-js client (loaded from CDN in
// index.html) for two reasons:
//   1. Built-in Auth: signUp / signInWithPassword / signOut /
//      resetPasswordForEmail. The library handles password hashing on the
//      server (bcrypt), JWT sessions, and refresh tokens automatically.
//   2. Per-user RLS: when a user is signed in, the client attaches their
//      JWT to every PostgREST request, so RLS policies can use auth.uid().
//
// We keep a thin SB wrapper around fetch() for the rest of the codebase
// that already uses it (orders, contact_messages, etc.). The wrapper now
// reads the current session token (if any) and sends it as the
// Authorization header instead of the anon key — that way authenticated
// users hit RLS as themselves, not as anon.
// ================================================================
const SUPABASE_URL = NAJDA_CONFIG.SUPABASE_URL;
const SUPABASE_KEY = NAJDA_CONFIG.SUPABASE_KEY;

// Single shared client. Auth state is persisted to localStorage by the
// library (key: sb-<project>-auth-token), session refreshes happen
// automatically in the background.
const sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession:    true,
    autoRefreshToken:  true,
    detectSessionInUrl: true,   // catches password-reset / verify redirects
  },
});

// Cached current access token (refreshed by the auth state listener below).
let _accessToken = null;
sbClient.auth.getSession().then(({ data }) => {
  _accessToken = data?.session?.access_token || null;
});
sbClient.auth.onAuthStateChange((_event, session) => {
  _accessToken = session?.access_token || null;
});

function _authHeaders() {
  // If signed in, send the JWT — RLS policies see auth.uid() = the user.
  // If not, send the anon key — RLS sees the anon role.
  return {
    'apikey':        SUPABASE_KEY,
    'Authorization': 'Bearer ' + (_accessToken || SUPABASE_KEY),
    'Content-Type':  'application/json',
    'Prefer':        'return=representation',
  };
}

// fetch() with timeout — browsers don't kill hanging requests by default,
// so a slow Supabase response would freeze the UI indefinitely. AbortController
// fires after `timeoutMs` and the wrapper throws a friendly Error.
const _DEFAULT_TIMEOUT_MS = 8000;
async function _fetchWithTimeout(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || _DEFAULT_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Request timed out. Please check your connection and try again.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// Pull a human-readable message out of a PostgREST / Supabase error body.
// Never returns the empty-object dump "{}" that we used to throw.
function _extractErrorMessage(data, status) {
  if (!data || typeof data !== 'object') return `Request failed (HTTP ${status || '?'}).`;
  return data.message
      || data.error_description
      || data.msg
      || data.error
      || data.hint
      || data.details
      || `Request failed (HTTP ${status || '?'}).`;
}

const SB = {
  async get(table, query) {
    const res = await _fetchWithTimeout(
      `${SUPABASE_URL}/rest/v1/${table}?${query}`,
      { headers: _authHeaders() }
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(_extractErrorMessage(data, res.status));
    return data;
  },
  async post(table, body) {
    const res = await _fetchWithTimeout(
      `${SUPABASE_URL}/rest/v1/${table}`,
      { method: 'POST', headers: _authHeaders(), body: JSON.stringify(body) }
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(_extractErrorMessage(data, res.status));
    return data;
  },
  async patch(table, query, body) {
    const res = await _fetchWithTimeout(
      `${SUPABASE_URL}/rest/v1/${table}?${query}`,
      { method: 'PATCH', headers: _authHeaders(), body: JSON.stringify(body) }
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(_extractErrorMessage(data, res.status));
    return data;
  },
};
