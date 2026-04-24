/**
 * Slice the cleaned index.html into:
 *   /components/nav.html       — <nav> + mobile-menu + cart drawer
 *   /components/toast.html     — <div class="toast">
 *   /pages/home.html           — #page-home (and every other #page-*)
 *   /pages/products.html
 *   /pages/product-detail.html
 *   /pages/auth.html
 *   /pages/checkout.html
 *   /pages/order-success.html
 *   /pages/account.html
 *   /pages/about.html
 *   /pages/contact.html
 *   /pages/admin.html
 *
 * Each fragment is stored verbatim (including its `<div id="page-*" class="page">` wrapper
 * and trailing `</div>`) so main.js can drop it straight into <main id="page-slot">.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC  = path.join(ROOT, 'scripts', '_index.cleaned.html');
const lines = fs.readFileSync(SRC, 'utf8').split('\n');
function slice(from, to) { return lines.slice(from - 1, to).join('\n'); }

function write(relPath, body) {
  const out = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, body.replace(/\s+$/,'') + '\n');
  console.log(`wrote ${relPath}  (${body.length} bytes)`);
}

/* ------------------------------------------------------------------ */
/* COMPONENTS                                                          */
/* ------------------------------------------------------------------ */

// nav = NAVIGATION comment through end of mobile-menu + cart drawer, ending
// just before the "<!-- ======================== HOME PAGE" marker at 3211.
// Line 3113 starts "<!-- NAVIGATION -->", and line 3210 is the closing </div>
// of the cart drawer (right before line 3211).
write('components/nav.html', slice(3113, 3210));

// toast
write('components/toast.html', slice(4973, 4973));

/* ------------------------------------------------------------------ */
/* PAGES — each ends with its own closing </div> on the line BEFORE the */
/* next section comment.                                                */
/* ------------------------------------------------------------------ */

// home:        3212–3807 (HOME PAGE section ends on line 3807, next comment is 3808)
// products:    3809–3828
// product-detail: 3831–4023
// auth:        4026–4119
// checkout:    4122–4385
// order-success: 4388–4432
// account:     4435–4475
// about:       4477–4617
// contact:     4619–4833
// admin:       4836–4968
const HOME_END = 3807;
const PRODUCTS_END = 3828;
const PDP_END = 4023;
const AUTH_END = 4119;
const CHECKOUT_END = 4385;
const ORDER_SUCCESS_END = 4432;
const ACCOUNT_END = 4475;
const ABOUT_END = 4617;
const CONTACT_END = 4833;
const ADMIN_END = 4968;

write('pages/home.html',           slice(3212, HOME_END));
write('pages/products.html',       slice(3809, PRODUCTS_END));
write('pages/product-detail.html', slice(3831, PDP_END));
write('pages/auth.html',           slice(4026, AUTH_END));
write('pages/checkout.html',       slice(4122, CHECKOUT_END));
write('pages/order-success.html',  slice(4388, ORDER_SUCCESS_END));
write('pages/account.html',        slice(4435, ACCOUNT_END));
write('pages/about.html',          slice(4477, ABOUT_END));
write('pages/contact.html',        slice(4619, CONTACT_END));
write('pages/admin.html',          slice(4836, ADMIN_END));

// Sanity-check: each fragment should contain exactly one `<div id="page-...`
// opening line (except nav which has none).
const pageFiles = ['home','products','product-detail','auth','checkout','order-success','account','about','contact','admin'];
for (const p of pageFiles) {
  const body = fs.readFileSync(path.join(ROOT, `pages/${p}.html`), 'utf8');
  const opens = (body.match(/<div id="page-[a-z-]+"/g) || []).length;
  if (opens !== 1) console.warn(`WARN ${p}.html has ${opens} page wrappers (expected 1)`);
}
console.log('\nall fragments written');
