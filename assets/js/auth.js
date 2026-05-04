// ================================================================
// AUTH — backed by Supabase's built-in auth service
//
// Replaces the previous self-rolled auth that stored plaintext passwords
// in najda_users.password_hash. Now:
//   - Passwords are bcrypt-hashed by Supabase, never seen by us
//   - Sessions are JWTs that auto-refresh (1h access, 1y refresh)
//   - Email verification + password reset are first-class flows
//
// najda_users is now a *profile* table keyed by id = auth.users.id. The
// profile is created on registration with a INSERT policy that requires
// auth.uid() = id, and read-back via a SELECT policy with the same check.
// ================================================================

// In-memory snapshot of the current session's profile, populated by
// _refreshProfile() whenever auth state changes. Pages call
// AUTH.getCurrentUser() to read it synchronously.
let _profileCache = null;

// Wrap a Promise with a hard client-side timeout. supabase-js auth
// methods have no built-in timeout, so a slow or broken email service
// can hang signUp / resetPasswordForEmail / updateUser indefinitely.
// On timeout, reject with a TimeoutError that the friendly handler
// can recognise.
function _withAuthTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, rej) => setTimeout(
      () => rej(Object.assign(new Error('Auth request timed out'), { name: 'TimeoutError' })),
      ms || 25000
    )),
  ]);
}

// Map a Supabase AuthError to a user-facing message. Handles:
//   - AuthRetryableFetchError (5xx from Supabase, often empty body)
//   - AuthApiError with a real text message
//   - Network failures (TypeError "Failed to fetch")
//   - Empty error bodies that previously rendered as "{}"
// `flow` is "register" or "login" so we can pick the right fallback copy.
function _friendlyAuthError(error, flow) {
  const name = (error && error.name)    || '';
  const raw  = (error && error.message) || '';
  const status = (error && error.status) || 0;

  // Client-side timeout. For sign-in this almost always means Supabase
  // rate-limited the request at the gateway (failed attempts pile up,
  // gateway holds requests instead of fast-rejecting). For signup it
  // typically means custom SMTP is slow or misconfigured.
  if (name === 'TimeoutError') {
    if (flow === 'register') {
      return "The auth server didn't respond in time. This usually means email delivery is misconfigured (custom SMTP needs to be set up in Supabase). Please contact support.";
    }
    return "Too many sign-in attempts in a short window — the server has temporarily slowed your requests. Please wait 15-20 minutes, then try once with a known-good password (or reset it via the link below).";
  }

  // 5xx / retryable transport errors — Supabase project is overloaded
  // OR the server-side email send (custom SMTP) failed/timed out.
  if (
    name === 'AuthRetryableFetchError' ||
    name === 'AuthUnknownError' ||
    (status >= 500 && status < 600)
  ) {
    return flow === 'register'
      ? "We couldn't reach our auth server right now. This often means the email service is misconfigured. Please try again in a moment, or contact support if it keeps happening."
      : "We couldn't reach our auth server right now. Please try again in a moment.";
  }

  // Network-layer failure (browser couldn't even open the connection).
  if (name === 'TypeError' && /failed to fetch|network/i.test(raw)) {
    return 'Network problem. Please check your internet connection and try again.';
  }

  // Known semantic errors with text messages we recognize.
  if (/already registered|already exists|user already/i.test(raw)) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (/invalid login credentials/i.test(raw)) {
    return 'Email or password is incorrect.';
  }
  if (/email not confirmed/i.test(raw)) {
    return 'Please confirm your email address before signing in. Check your inbox for the verification link.';
  }
  if (/invalid.*email|email.*invalid/i.test(raw)) {
    return 'Please enter a valid email address.';
  }
  if (/password.*weak|weak.*password|password.*at least|password should be at least/i.test(raw)) {
    return 'Password is too weak. Use at least 8 characters with a mix of letters and numbers.';
  }
  if (/rate.?limit|too many/i.test(raw)) {
    return flow === 'register'
      ? "We've sent too many emails to this address recently. Please wait a few minutes and try again."
      : 'Too many sign-in attempts. Please wait a moment and try again.';
  }

  // Pass through anything that looks like a real human-readable message.
  if (raw && raw.length > 1 && raw.length < 200 && raw[0] !== '{') return raw;

  // Last resort.
  return flow === 'register'
    ? 'Registration failed. Please try again or contact support.'
    : 'Sign-in failed. Please try again.';
}

const AUTH = {
  /** Synchronous read used by render code. May be stale by a few ms after
   *  a sign-in/out — pages re-render via updateNavAuth() in those events. */
  getCurrentUser() { return _profileCache; },

  async register(fname, lname, email, password) {
    const cleanEmail = email.trim().toLowerCase();
    let data, error;
    try {
      ({ data, error } = await _withAuthTimeout(sbClient.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          // Stored on auth.users.raw_user_meta_data — readable by the user
          // but is NOT a substitute for the profile row in najda_users.
          data: { first_name: fname, last_name: lname },
          emailRedirectTo: window.location.origin,
        },
      })));
    } catch (e) {
      console.warn('[auth] signUp threw:', e.name);
      return { error: _friendlyAuthError(e, 'register') };
    }
    if (error) {
      // Don't log the full error object — leaks Supabase internals to the
      // user's DevTools and shows up in error trackers if one is added later.
      console.warn('[auth] signUp failed');
      return { error: _friendlyAuthError(error, 'register') };
    }
    // Create the profile row. RLS requires auth.uid() = id.
    if (data.user) {
      try {
        await SB.post('najda_users', {
          id: data.user.id,
          first_name: fname,
          last_name:  lname,
          email:      cleanEmail,
        });
      } catch (e) {
        // Profile row failed but auth user exists — they can still sign in,
        // the profile will be back-filled on next login. Log for diagnostics.
        console.warn('[auth] profile insert failed:', e.message);
      }
    }
    await _refreshProfile();
    // If email confirmation is enabled in Supabase, data.session is null
    // until they click the link. Surface that state to the caller.
    if (!data.session) {
      return {
        user: _profileCache,
        needsEmailVerification: true,
      };
    }
    return { user: _profileCache };
  },

  async login(email, password) {
    let data, error;
    try {
      ({ data, error } = await _withAuthTimeout(sbClient.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })));
    } catch (e) {
      console.warn('[auth] signIn threw:', e.name);
      return { error: _friendlyAuthError(e, 'login') };
    }
    if (error) {
      console.warn('[auth] signIn failed');
      return { error: _friendlyAuthError(error, 'login') };
    }
    await _refreshProfile();
    return { user: _profileCache };
  },

  async logout() {
    await sbClient.auth.signOut();
    _profileCache = null;
  },

  async sendPasswordReset(email) {
    let error;
    try {
      ({ error } = await _withAuthTimeout(sbClient.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: window.location.origin + '/?type=recovery' },
      )));
    } catch (e) {
      console.warn('[auth] resetPasswordForEmail threw:', e.name);
      return { error: _friendlyAuthError(e, 'login') };
    }
    if (error) return { error: error.message || 'Could not send reset email.' };
    return { ok: true };
  },

  /** Called by the password-reset flow after the user clicks the link in
   *  their email and is back on the site with a recovery session. */
  async setNewPassword(newPassword) {
    let error;
    try {
      ({ error } = await _withAuthTimeout(sbClient.auth.updateUser({ password: newPassword })));
    } catch (e) {
      console.warn('[auth] updateUser threw:', e.name);
      return { error: _friendlyAuthError(e, 'login') };
    }
    if (error) return { error: error.message || 'Could not update password.' };
    return { ok: true };
  },

  /** Re-fetch the najda_users profile row and update the in-memory cache.
   *  Call this after writing to the profile (e.g., name change). */
  async refresh() { await _refreshProfile(); },
};

// Pulls the najda_users profile row for the current auth user and caches
// it. Called after sign-in / sign-up / page load.
//
// IMPORTANT: when email-confirm is enabled, signUp() creates the auth.users
// row but the user has no session yet, so they can't satisfy our
// "auth.uid() = id" RLS policy to insert their najda_users row. We
// therefore backfill the profile row HERE — on first sign-in after
// verification — when the user has a valid JWT. Without this backfill,
// orders.user_id has no matching najda_users.id and the FK insert fails.
async function _refreshProfile() {
  // Use getSession() (local-only, instant) instead of getUser() which
  // makes a blocking network round-trip to Supabase to validate the JWT.
  // A hanging getUser() call locks the bootstrap and the page never
  // renders. getSession() returns the cached session immediately and
  // supabase-js auto-refreshes the JWT in the background.
  const sessRes = await sbClient.auth.getSession();
  const user = sessRes?.data?.session?.user;
  if (!user) { _profileCache = null; return; }

  let profile = null;
  try {
    const rows = await SB.get('najda_users', `id=eq.${user.id}&select=*`);
    profile = rows && rows[0];
  } catch (e) {
    // Read failed — log and fall through to the backfill / metadata path.
    console.warn('[auth] profile read failed:', e.message);
  }

  // Backfill the profile row if it doesn't exist. Now that we have a
  // session, the RLS policy "users can insert their own profile" will
  // accept the insert (auth.uid() = id).
  if (!profile) {
    const meta = user.user_metadata || {};
    const fname = meta.first_name || '';
    const lname = meta.last_name  || '';
    try {
      const inserted = await SB.post('najda_users', {
        id:         user.id,
        email:      user.email,
        first_name: fname,
        last_name:  lname,
      });
      profile = inserted && inserted[0];
    } catch (e) {
      // Insert failed (possibly RLS race or duplicate). Use metadata-only
      // fallback so the UI still works; orders may still fail until the
      // row exists in najda_users.
      console.warn('[auth] profile backfill failed:', e.message);
      profile = {
        id:         user.id,
        email:      user.email,
        first_name: fname || (user.email || '').split('@')[0],
        last_name:  lname,
        is_admin:   false,
      };
    }
  }

  _profileCache = {
    id:        profile.id,
    firstName: profile.first_name,
    lastName:  profile.last_name,
    name:      ((profile.first_name || '') + ' ' + (profile.last_name || '')).trim() || profile.email,
    email:     profile.email,
    isAdmin:   profile.is_admin === true,
  };
}

// Boot: hydrate the profile cache from any persisted session and listen
// for changes. updateNavAuth() / pages re-read AUTH.getCurrentUser() on
// the dispatched 'auth-changed' event.

// Detect fresh sign-ups arriving via email verify. When the user clicks
// the Supabase "Confirm Sign Up" link, the browser lands here with a
// hash fragment like `#access_token=...&refresh_token=...&type=signup`,
// which the supabase-js client (detectSessionInUrl) auto-consumes and
// fires SIGNED_IN. We detect that signup-arrival case and:
//   - clear the URL fragment so a page refresh doesn't re-trigger
//   - show a welcome toast and route them to home
const _signupArrivalDetected = (() => {
  const h = window.location.hash || '';
  return h.includes('access_token=') && (h.includes('type=signup') || h.includes('type=email_change'));
})();

sbClient.auth.onAuthStateChange(async (event, session) => {
  // SIGNED_OUT: clear synchronously so the nav flips immediately. Calling
  // _refreshProfile() here would race against signOut's internal cleanup
  // and could re-fetch a stale user, leaving the nav stuck on the old
  // identity until a manual page refresh.
  if (event === 'SIGNED_OUT') {
    _profileCache = null;
  } else if (event === 'PASSWORD_RECOVERY') {
    // Supabase parsed a recovery token from the URL. Don't refresh the
    // profile (the recovery session has limited scope); just show the
    // reset form. The supabase client races initApp's loadAllPages, so
    // the auth fragment may not be in the DOM yet — _showResetWhenReady
    // polls until it is, then renders.
    _showResetWhenReady();
  } else {
    // SIGNED_IN, TOKEN_REFRESHED, USER_UPDATED, INITIAL_SESSION → re-pull
    // the profile from najda_users (and backfill it if missing).
    await _refreshProfile();
  }

  if (typeof updateNavAuth === 'function') updateNavAuth();
  document.dispatchEvent(new CustomEvent('auth-changed', { detail: { event } }));

  // Special-case the just-verified signup landing.
  if (event === 'SIGNED_IN' && _signupArrivalDetected && _profileCache) {
    history.replaceState(null, '', window.location.pathname);
    if (typeof showToast === 'function') {
      showToast('Email verified. Welcome to NAJDA, ' + (_profileCache.firstName || '') + '!', 'success');
    }
    if (typeof showPage === 'function') showPage('home');
  }
});
// Initial load — populate _profileCache before main.js calls updateNavAuth().
_refreshProfile();

let authRedirectToCheckout = false;

function updateNavAuth() {
  const user = AUTH.getCurrentUser();
  const ddLoggedIn  = document.getElementById('dd-logged-in');
  const ddLoggedOut = document.getElementById('dd-logged-out');
  const label = document.getElementById('account-nav-label');
  const mobileLogin   = document.getElementById('mobile-login-link');
  const mobileAccount = document.getElementById('mobile-account-link');
  const mobileLogout  = document.getElementById('mobile-logout-link');
  if (!ddLoggedIn || !ddLoggedOut || !label) return;
  if (user) {
    ddLoggedIn.style.display = 'block'; ddLoggedOut.style.display = 'none';
    label.textContent = user.firstName || user.name.split(' ')[0];
    if (mobileLogin)   mobileLogin.style.display   = 'none';
    if (mobileAccount) mobileAccount.style.display = 'block';
    if (mobileLogout)  mobileLogout.style.display  = 'block';
  } else {
    ddLoggedIn.style.display = 'none'; ddLoggedOut.style.display = 'block';
    label.textContent = 'Account';
    if (mobileLogin)   mobileLogin.style.display   = 'block';
    if (mobileAccount) mobileAccount.style.display = 'none';
    if (mobileLogout)  mobileLogout.style.display  = 'none';
  }
}

function goToAuth(tab) { showPage('auth'); switchAuthTab(tab || 'login'); authRedirectToCheckout = false; }

function switchAuthTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
  document.getElementById('auth-login-form').style.display  = tab === 'login'  ? 'block' : 'none';
  document.getElementById('auth-signup-form').style.display = tab === 'signup' ? 'block' : 'none';
  // Hide forgot/reset/verify cards when toggling tabs
  const fp = document.getElementById('auth-forgot-form');
  const rp = document.getElementById('auth-reset-form');
  const vc = document.getElementById('auth-verify-card');
  if (fp) fp.style.display = 'none';
  if (rp) rp.style.display = 'none';
  if (vc) vc.style.display = 'none';
  document.getElementById('auth-error').classList.remove('show');
  document.getElementById('auth-error').style.borderColor = '';
  document.getElementById('auth-error').style.color = '';
}

function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg; el.classList.add('show');
}

function showAuthSuccess(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.add('show');
  el.style.borderColor = 'var(--success)';
  el.style.color = 'var(--success)';
}

async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass  = document.getElementById('login-password').value;
  let valid = true;
  if (!isEmail(email)) { document.getElementById('login-email').classList.add('error'); document.getElementById('lerr-email').classList.add('show'); valid = false; }
  else { document.getElementById('login-email').classList.remove('error'); document.getElementById('lerr-email').classList.remove('show'); }
  if (!pass) { document.getElementById('login-password').classList.add('error'); document.getElementById('lerr-password').classList.add('show'); valid = false; }
  else { document.getElementById('login-password').classList.remove('error'); document.getElementById('lerr-password').classList.remove('show'); }
  if (!valid) return;
  document.getElementById('login-btn-text').style.display = 'none';
  document.getElementById('login-spinner').style.display  = 'inline-block';
  const result = await AUTH.login(email, pass);
  document.getElementById('login-btn-text').style.display = 'inline';
  document.getElementById('login-spinner').style.display  = 'none';
  if (result.error) { showAuthError(result.error); return; }
  updateNavAuth();
  showToast('Welcome back, ' + result.user.firstName + '!', 'success');
  if (authRedirectToCheckout) { authRedirectToCheckout = false; showPage('checkout'); initCheckout(); }
  else showPage('home');
}

async function doSignup() {
  const fname = document.getElementById('signup-fname').value.trim();
  const lname = document.getElementById('signup-lname').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const pass  = document.getElementById('signup-password').value;
  const pass2 = document.getElementById('signup-password2').value;
  let valid = true;
  const vf = (id, errId, check) => { const el = document.getElementById(id); const err = document.getElementById(errId); const ok = check(el.value); el.classList.toggle('error',!ok); err.classList.toggle('show',!ok); if(!ok) valid=false; };
  vf('signup-fname','serr-fname',v=>v.trim().length>=2);
  vf('signup-lname','serr-lname',v=>v.trim().length>=2);
  vf('signup-email','serr-email',v=>isEmail(v));
  vf('signup-password','serr-password',v=>v.length>=8);
  const p2el = document.getElementById('signup-password2'), p2err = document.getElementById('serr-password2');
  if (pass !== pass2) { p2el.classList.add('error'); p2err.classList.add('show'); valid=false; }
  else { p2el.classList.remove('error'); p2err.classList.remove('show'); }
  if (!valid) return;

  const setBusy = (busy) => {
    document.getElementById('signup-btn-text').style.display = busy ? 'none' : 'inline';
    document.getElementById('signup-spinner').style.display  = busy ? 'inline-block' : 'none';
  };

  setBusy(true);
  let result;
  try {
    result = await AUTH.register(fname, lname, email, pass);
  } catch (err) {
    // Defensive — register() shouldn't normally throw, but if anything
    // does (network blip, library bug), unblock the UI so the user can
    // retry instead of staring at a frozen spinner.
    console.error('[auth] doSignup unexpected error');
    setBusy(false);
    showAuthError('Something went wrong. Please check your connection and try again.');
    return;
  }
  setBusy(false);

  if (result.error) { showAuthError(result.error); return; }

  if (result.needsEmailVerification) {
    // Email confirmation is on in Supabase. Replace the form with a
    // dedicated success card so the user knows exactly what just
    // happened and what to do next. Auto-tab-switch dropped — it
    // confused users by hiding the success message under the login form.
    showSignupVerifyCard(email);
    return;
  }

  updateNavAuth();
  showToast('Account created! Welcome to NAJDA, ' + fname + '!', 'success');
  if (authRedirectToCheckout) { authRedirectToCheckout = false; showPage('checkout'); initCheckout(); }
  else showPage('home');
}

function showSignupVerifyCard(email) {
  // Hide both forms, render a check-your-email card in the auth-card area.
  document.getElementById('auth-login-form').style.display  = 'none';
  document.getElementById('auth-signup-form').style.display = 'none';
  const fp = document.getElementById('auth-forgot-form'); if (fp) fp.style.display = 'none';
  const rp = document.getElementById('auth-reset-form');  if (rp) rp.style.display = 'none';
  document.getElementById('auth-error').classList.remove('show');

  // Use the existing success card slot if it exists, otherwise inject one.
  let card = document.getElementById('auth-verify-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'auth-verify-card';
    card.style.cssText = 'padding:1.25rem 0; text-align:center;';
    document.querySelector('.auth-card').appendChild(card);
  }
  card.style.display = 'block';
  card.innerHTML = `
    <div style="margin: 0 auto 1.25rem; width:48px; height:48px; border-radius:50%;
                background: var(--navy-deep); border: 1px solid var(--border-amber);
                display:flex; align-items:center; justify-content:center; color: var(--amber);">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
           stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
        <polyline points="22,6 12,13 2,6"/>
      </svg>
    </div>
    <h3 style="font-family: var(--font-display); font-size: 1.5rem; font-weight: 600;
               color: var(--white); letter-spacing: -0.01em; margin-bottom: 0.75rem;">
      Check your inbox
    </h3>
    <p style="font-size: 0.95rem; color: var(--text-body); line-height: 1.55;
              max-width: 38ch; margin: 0 auto 1.25rem;">
      We've sent a verification link to <strong style="color: var(--white)">${esc(email)}</strong>.
      Click the link in that email to activate your account, then come back here to sign in.
    </p>
    <p style="font-size: 0.8rem; color: var(--muted); line-height: 1.55; max-width: 38ch; margin: 0 auto 1.5rem;">
      Didn't receive it? Check your spam folder, or the email address you entered. The link expires in 24 hours.
    </p>
    <button class="auth-guest-btn" onclick="hideSignupVerifyCard();switchAuthTab('login');document.getElementById('login-email').value='${esc(email)}';">
      Back to sign in
    </button>
  `;
}
function hideSignupVerifyCard() {
  const card = document.getElementById('auth-verify-card');
  if (card) card.style.display = 'none';
}

function continueAsGuest() {
  if (authRedirectToCheckout) { authRedirectToCheckout = false; showPage('checkout'); initCheckout(); }
  else showPage('home');
}

async function logout() {
  await AUTH.logout();
  // Clear the cart on sign-out — the cart should not persist across
  // sessions on a shared device. (Standard e-commerce trades this off
  // either way; we're choosing privacy/clarity over guest-cart resume.)
  if (typeof CART !== 'undefined' && typeof saveCart === 'function') {
    CART = [];
    saveCart();
    if (typeof renderCartItems === 'function') renderCartItems();
  }
  updateNavAuth();
  showToast('Signed out successfully.', '');
  showPage('home');
}

function toggleAccountDropdown() { document.getElementById('account-dropdown').classList.toggle('open'); }
function closeDropdown() { const el = document.getElementById('account-dropdown'); if (el) el.classList.remove('open'); }
document.addEventListener('click', e => {
  const wrap = document.getElementById('nav-account-wrap');
  if (wrap && !wrap.contains(e.target)) closeDropdown();
});

// ----- Forgot password / reset flow ------------------------------------

function showForgotPassword() {
  if (currentPage !== 'auth') showPage('auth');
  document.getElementById('auth-login-form').style.display  = 'none';
  document.getElementById('auth-signup-form').style.display = 'none';
  const fp = document.getElementById('auth-forgot-form');
  if (fp) fp.style.display = 'block';
  document.getElementById('auth-error').classList.remove('show');
}

function backToLogin() {
  switchAuthTab('login');
}

async function doForgotPassword() {
  const email = document.getElementById('forgot-email').value.trim();
  if (!isEmail(email)) {
    showAuthError('Please enter a valid email address.');
    return;
  }
  const btnText    = document.getElementById('forgot-btn-text');
  const btnSpinner = document.getElementById('forgot-spinner');
  if (btnText)    btnText.style.display = 'none';
  if (btnSpinner) btnSpinner.style.display = 'inline-block';
  const result = await AUTH.sendPasswordReset(email);
  if (btnText)    btnText.style.display = 'inline';
  if (btnSpinner) btnSpinner.style.display = 'none';
  if (result.error) { showAuthError(result.error); return; }
  showAuthSuccess('If an account exists for ' + email + ', a reset link has been sent. Check your inbox.');
}

// Triggered automatically by the auth state listener when Supabase
// detects a 'PASSWORD_RECOVERY' event from the URL (after the user
// clicks the link in the reset email).
function showResetPasswordForm() {
  showPage('auth');
  document.getElementById('auth-login-form').style.display  = 'none';
  document.getElementById('auth-signup-form').style.display = 'none';
  const fp = document.getElementById('auth-forgot-form');
  if (fp) fp.style.display = 'none';
  const rp = document.getElementById('auth-reset-form');
  if (rp) rp.style.display = 'block';
  document.getElementById('auth-error').classList.remove('show');
}

// Poll until the auth page fragment is in the DOM, then show the reset
// form. supabase-js fires PASSWORD_RECOVERY during client init, which
// can land before main.js's loadAllPages() finishes injecting fragments.
// Without this poll, the recovery handler runs against an empty DOM and
// silently no-ops, so clicking the email link "does nothing."
function _showResetWhenReady(retries) {
  retries = retries || 0;
  if (document.getElementById('auth-reset-form') && typeof showPage === 'function') {
    showResetPasswordForm();
    return;
  }
  if (retries > 100) {  // ~10 seconds total
    console.warn('[auth] PASSWORD_RECOVERY: page fragments never loaded, giving up');
    return;
  }
  setTimeout(() => _showResetWhenReady(retries + 1), 100);
}

async function doResetPassword() {
  const p1 = document.getElementById('reset-password').value;
  const p2 = document.getElementById('reset-password2').value;
  if (p1.length < 8) { showAuthError('Password must be at least 8 characters.'); return; }
  if (p1 !== p2)     { showAuthError('Passwords do not match.'); return; }
  const btnText    = document.getElementById('reset-btn-text');
  const btnSpinner = document.getElementById('reset-spinner');
  if (btnText)    btnText.style.display = 'none';
  if (btnSpinner) btnSpinner.style.display = 'inline-block';
  const result = await AUTH.setNewPassword(p1);
  if (btnText)    btnText.style.display = 'inline';
  if (btnSpinner) btnSpinner.style.display = 'none';
  if (result.error) { showAuthError(result.error); return; }
  showToast('Password updated. You are signed in.', 'success');
  // Clean up the URL fragment so a refresh doesn't re-trigger recovery.
  history.replaceState(null, '', window.location.pathname);
  showPage('home');
}
