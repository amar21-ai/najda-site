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

const AUTH = {
  /** Synchronous read used by render code. May be stale by a few ms after
   *  a sign-in/out — pages re-render via updateNavAuth() in those events. */
  getCurrentUser() { return _profileCache; },

  async register(fname, lname, email, password) {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await sbClient.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        // Stored on auth.users.raw_user_meta_data — readable by the user
        // but is NOT a substitute for the profile row in najda_users.
        data: { first_name: fname, last_name: lname },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) {
      const msg = /already registered|already exists/i.test(error.message)
        ? 'An account with this email already exists. Please sign in instead.'
        : (error.message || 'Registration failed. Please try again.');
      return { error: msg };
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
    const { data, error } = await sbClient.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      const msg = /invalid login credentials/i.test(error.message)
        ? 'Email or password is incorrect.'
        : /email not confirmed/i.test(error.message)
        ? 'Please confirm your email address before signing in. Check your inbox for the verification link.'
        : (error.message || 'Sign-in failed. Please try again.');
      return { error: msg };
    }
    await _refreshProfile();
    return { user: _profileCache };
  },

  async logout() {
    await sbClient.auth.signOut();
    _profileCache = null;
  },

  async sendPasswordReset(email) {
    const { error } = await sbClient.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      { redirectTo: window.location.origin + '/?type=recovery' },
    );
    if (error) return { error: error.message || 'Could not send reset email.' };
    return { ok: true };
  },

  /** Called by the password-reset flow after the user clicks the link in
   *  their email and is back on the site with a recovery session. */
  async setNewPassword(newPassword) {
    const { error } = await sbClient.auth.updateUser({ password: newPassword });
    if (error) return { error: error.message || 'Could not update password.' };
    return { ok: true };
  },

  /** Re-fetch the najda_users profile row and update the in-memory cache.
   *  Call this after writing to the profile (e.g., name change). */
  async refresh() { await _refreshProfile(); },
};

// Pulls the najda_users profile row for the current auth user and caches
// it. Called after sign-in / sign-up / page load. Falls back to the auth
// user metadata if the profile row hasn't been created yet (rare race).
async function _refreshProfile() {
  const { data: { user } } = await sbClient.auth.getUser();
  if (!user) { _profileCache = null; return; }

  let profile = null;
  try {
    const rows = await SB.get('najda_users', `id=eq.${user.id}&select=*`);
    profile = rows && rows[0];
  } catch (e) {
    // RLS denied or network failure — fall through to metadata fallback.
  }
  if (!profile) {
    const meta = user.user_metadata || {};
    profile = {
      id:         user.id,
      email:      user.email,
      first_name: meta.first_name || (user.email || '').split('@')[0],
      last_name:  meta.last_name  || '',
      is_admin:   false,
    };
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
sbClient.auth.onAuthStateChange(async (event, _session) => {
  await _refreshProfile();
  if (typeof updateNavAuth === 'function') updateNavAuth();
  if (event === 'PASSWORD_RECOVERY') {
    // Supabase parsed a recovery token from the URL. Show the reset form.
    if (typeof showResetPasswordForm === 'function') showResetPasswordForm();
  }
  document.dispatchEvent(new CustomEvent('auth-changed', { detail: { event } }));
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
  // Hide forgot/reset forms when toggling tabs
  const fp = document.getElementById('auth-forgot-form');
  const rp = document.getElementById('auth-reset-form');
  if (fp) fp.style.display = 'none';
  if (rp) rp.style.display = 'none';
  document.getElementById('auth-error').classList.remove('show');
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
  document.getElementById('signup-btn-text').style.display = 'none';
  document.getElementById('signup-spinner').style.display  = 'inline-block';
  const result = await AUTH.register(fname, lname, email, pass);
  document.getElementById('signup-btn-text').style.display = 'inline';
  document.getElementById('signup-spinner').style.display  = 'none';
  if (result.error) { showAuthError(result.error); return; }
  if (result.needsEmailVerification) {
    // Email confirmation is on in Supabase — we can't sign them in yet.
    showAuthSuccess('Account created. Check your inbox for a verification link, then sign in.');
    switchAuthTab('login');
    document.getElementById('login-email').value = email;
    return;
  }
  updateNavAuth();
  showToast('Account created! Welcome to NAJDA, ' + fname + '!', 'success');
  if (authRedirectToCheckout) { authRedirectToCheckout = false; showPage('checkout'); initCheckout(); }
  else showPage('home');
}

function continueAsGuest() {
  if (authRedirectToCheckout) { authRedirectToCheckout = false; showPage('checkout'); initCheckout(); }
  else showPage('home');
}

async function logout() {
  await AUTH.logout();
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
