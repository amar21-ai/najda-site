// ================================================================
// BOOTSTRAP — orchestrates the full app startup
//   1. Inject nav + toast
//   2. Inject all page fragments into <main id="page-slot">
//   3. Fetch /data/*.json
//   4. Initialize cart, auth-aware nav, currency selector
//   5. Render product cards and show the home page
// ================================================================
async function initApp() {
  try {
    // 1. Shared components
    await Promise.all([
      injectHTML('#nav-slot',   '/components/nav.html'),
      injectHTML('#toast-slot', '/components/toast.html'),
    ]);

    // 2. All page fragments (load all at once — they're small now
    //    that media is extracted to /assets/images/)
    await loadAllPages('#page-slot');

    // 3. Data
    await loadData();

    // 4. Session state.
    //    Supabase Auth client (in supabase.js) detects any persisted JWT
    //    and any password-recovery / email-verify URL params on its own.
    //    AUTH._refreshProfile fires from the auth state listener — we
    //    wait one tick so the cache is populated before updateNavAuth().
    loadCart();
    await new Promise(r => setTimeout(r, 0));
    // Defensive: if AUTH.refresh hangs or throws, do NOT block the
    // bootstrap. The page must render even if auth state can't be loaded.
    try {
      if (typeof AUTH !== 'undefined' && AUTH.refresh) {
        await Promise.race([
          AUTH.refresh(),
          new Promise((_, rej) => setTimeout(() => rej(new Error('auth refresh timeout')), 3000)),
        ]);
      }
    } catch (e) {
      console.warn('[main] AUTH.refresh failed/timed out — continuing without session:', e.message);
    }
    updateNavAuth();
    initCurrency();

    // 5. Initial render — visible products only
    const visibleProducts = PRODUCTS.filter(p => p.visible !== false);
    renderProducts('home-products', visibleProducts);
    renderProducts('all-products',  visibleProducts);

    // 6. Brand-level UI
    initTicker();
    initReveal();

    // Route based on the current URL — so direct hits on /products,
    // /about, /products/bracelet etc. land on the right page on first
    // paint instead of always defaulting to home.
    if (typeof routeFromURL === 'function') routeFromURL();
    else showPage('home');

    // 7. 3D bracelet viewer — best-effort, must not block page render.
    //    Loaded as ES module so it can pull Three.js from the importmap.
    //    Silently no-ops if the .glb is missing or WebGL unavailable.
    import('/assets/js/bracelet-viewer.js?v=20260501f')
      .then(m => m.initBraceletViewer('#bracelet-3d-stage'))
      .catch(err => console.info('[bracelet-viewer] skipped:', err.message));
  } catch (err) {
    console.error('NAJDA init failed:', err);
    const slot = document.getElementById('page-slot');
    if (slot) {
      slot.innerHTML = `<div style="padding:4rem 2rem;text-align:center;color:var(--muted)">
        <h2 style="color:var(--white);margin-bottom:1rem">Could not load the site</h2>
        <p>Make sure the site is served over HTTP (not opened as a file://).</p>
        <p style="font-size:0.85rem;margin-top:1rem;opacity:.6">${err.message}</p>
      </div>`;
    }
  }
}

window.addEventListener('DOMContentLoaded', initApp);
