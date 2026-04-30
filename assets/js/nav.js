// ================================================================
// NAVIGATION — SPA page routing driven by showPage(id) + URL routing
// Page HTML fragments are pre-loaded into <main id="page-slot">. The
// browser URL is kept in sync via the History API so refresh / share /
// back-forward all work. Cloudflare's not_found_handling: spa setting
// (in wrangler.json) makes any deep link return index.html so the
// router can re-activate the matching page on first paint.
// ================================================================
let currentPage = 'home';

// id ↔ path mapping. Keep paths simple and singular-noun where possible.
const PAGE_PATHS = {
  'home':           '/',
  'products':       '/products',
  'about':          '/about',
  'contact':        '/contact',
  'auth':           '/auth',
  'checkout':       '/checkout',
  'order-success':  '/order-success',
  'account':        '/account',
  'admin':          '/admin',
  // 'detail' uses /products/<productId> and is set by showProductDetail.
};

function _pathForPage(id) { return PAGE_PATHS[id] || '/'; }

function showPage(id, opts) {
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

  // URL sync. Skipped when the navigation came from popstate (browser
  // back/forward) or from the initial route resolver — in both cases
  // the URL is already where it should be and pushing again would
  // duplicate the history entry.
  if (!opts || opts.skipUrlUpdate !== true) {
    const path = _pathForPage(id);
    if (window.location.pathname !== path) {
      history.pushState({ page: id }, '', path);
    }
  }
}

function toggleMenu() { document.getElementById('mobileMenu').classList.toggle('open'); }

// Resolve the current URL to a page activation. Called on initial page
// load (so a direct hit on /products lands on the products page) and
// on every browser back/forward (popstate).
function routeFromURL() {
  const path = window.location.pathname || '/';

  // /products/<productId> → product detail
  const detailMatch = path.match(/^\/products\/([\w-]+)\/?$/);
  if (detailMatch) {
    if (typeof showProductDetail === 'function') {
      showProductDetail(detailMatch[1], { skipUrlUpdate: true });
      return;
    }
  }

  // Reverse-lookup the path to a page id. Strip a trailing slash so
  // /about/ and /about both work.
  const norm = path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
  const id = Object.keys(PAGE_PATHS).find(k => PAGE_PATHS[k] === norm) || 'home';
  showPage(id, { skipUrlUpdate: true });
}

window.addEventListener('popstate', routeFromURL);
