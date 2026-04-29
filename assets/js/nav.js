// ================================================================
// NAVIGATION — SPA page routing driven by showPage(id)
// Page HTML fragments are pre-loaded into <main id="page-slot">.
// ================================================================
let currentPage = 'home';

function showPage(id) {
  if (id === 'orders') { id = 'account'; }
  // Admin page is gated client-side on AUTH.getCurrentUser().isAdmin.
  // The real defense is Supabase RLS — see SECURITY.md. This is just to
  // hide the dashboard UI from casual visitors who try showPage('admin').
  if (id === 'admin') {
    const u = (typeof AUTH !== 'undefined') ? AUTH.getCurrentUser() : null;
    if (!u || !u.isAdmin) {
      if (typeof showToast === 'function') showToast('You do not have access to this page.', 'error');
      id = u ? 'account' : 'home';
    }
  }
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  const target = document.getElementById('page-'+id);
  if (!target) return;
  target.classList.add('active');
  currentPage = id;
  window.scrollTo(0,0);
  closeDropdown();
  if (id==='products') renderProducts('all-products', PRODUCTS);
  if (id==='home')     renderProducts('home-products', PRODUCTS);
  if (id==='admin')    renderAdmin();
  if (id==='account')  renderAccountPage();

  // Pick up any reveal/data-count elements inside the newly-active
  // page that weren't visible at bootstrap.
  if (typeof rescanReveal === 'function') rescanReveal();
}

function toggleMenu() { document.getElementById('mobileMenu').classList.toggle('open'); }
