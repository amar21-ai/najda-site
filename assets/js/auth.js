// ================================================================
// AUTH — Supabase-backed, session in localStorage
// ================================================================
const AUTH = {
  getCurrentUser() {
    try { return JSON.parse(localStorage.getItem('najda_session') || 'null'); } catch(e) { return null; }
  },
  setCurrentUser(user) { localStorage.setItem('najda_session', JSON.stringify(user)); },
  clearCurrentUser() { localStorage.removeItem('najda_session'); },

  async register(fname, lname, email, password) {
    const existing = await SB.get('najda_users', `email=eq.${encodeURIComponent(email.toLowerCase())}&select=id`);
    if (existing && existing.length > 0)
      return { error: 'An account with this email already exists. Please sign in instead.' };
    let data;
    try {
      data = await SB.post('najda_users', {
        first_name: fname, last_name: lname,
        email: email.toLowerCase(), password_hash: password,
      });
    } catch(e) { return { error: 'Registration failed. Please try again.' }; }
    const row = data[0];
    const user = { id: row.id, firstName: row.first_name, lastName: row.last_name, name: row.first_name + ' ' + row.last_name, email: row.email, isAdmin: row.is_admin === true };
    this.setCurrentUser(user);
    return { user };
  },

  async login(email, password) {
    const data = await SB.get('najda_users', `email=eq.${encodeURIComponent(email.toLowerCase())}&select=*`);
    if (!data || data.length === 0) return { error: 'No account found with this email address.' };
    const row = data[0];
    if (row.password_hash !== password) return { error: 'Incorrect password. Please try again.' };
    const user = { id: row.id, firstName: row.first_name, lastName: row.last_name, name: row.first_name + ' ' + row.last_name, email: row.email, isAdmin: row.is_admin === true };
    this.setCurrentUser(user);
    return { user };
  },
};

let authRedirectToCheckout = false;

function updateNavAuth() {
  const user = AUTH.getCurrentUser();
  const ddLoggedIn  = document.getElementById('dd-logged-in');
  const ddLoggedOut = document.getElementById('dd-logged-out');
  const label = document.getElementById('account-nav-label');
  const mobileLogin   = document.getElementById('mobile-login-link');
  const mobileAccount = document.getElementById('mobile-account-link');
  const mobileLogout  = document.getElementById('mobile-logout-link');
  if (!ddLoggedIn || !ddLoggedOut || !label) return;  // nav not yet injected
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
  document.getElementById('auth-error').classList.remove('show');
}

function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg; el.classList.add('show');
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
  updateNavAuth();
  showToast('Account created! Welcome to NAJDA, ' + fname + '!', 'success');
  if (authRedirectToCheckout) { authRedirectToCheckout = false; showPage('checkout'); initCheckout(); }
  else showPage('home');
}

function continueAsGuest() {
  if (authRedirectToCheckout) { authRedirectToCheckout = false; showPage('checkout'); initCheckout(); }
  else showPage('home');
}

function logout() {
  AUTH.clearCurrentUser();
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

function showForgotPassword() { showToast('Password reset: email support@najda.com for account recovery.', ''); }
