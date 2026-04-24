/**
 * Slice the <style> block of the cleaned index.html into five CSS files
 * under /assets/css/. Each output file is produced by concatenating
 * 1-based inclusive line ranges from the original <style> contents.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC  = path.join(ROOT, 'scripts', '_index.cleaned.html');
const CSS  = path.join(ROOT, 'assets', 'css');

const lines = fs.readFileSync(SRC, 'utf8').split('\n');

// Sanity-check where <style> and </style> are.
const styleOpen  = lines.findIndex(l => /<style>/.test(l));        // 0-based index
const styleClose = lines.findIndex(l => /<\/style>/.test(l));
if (styleOpen < 0 || styleClose < 0) throw new Error('style tags not found');

// Ranges are expressed in ORIGINAL file line numbers (1-based, as used in the plan).
// We translate to 0-based and slice.
function slice(from, to) {
  return lines.slice(from - 1, to).join('\n'); // inclusive to
}

// Raw section boundaries identified earlier via grep.
// base.css = :root/reset/typography (17–64)
const base = slice(18, 64);

// layout.css = NAV (65–167), PAGES wrapper (168–177), FOOTER (1388–1499), CART DRAWER (1795–1961)
const layout = [
  '/* ================== NAV ================== */',
  slice(66, 167),
  '/* ================== PAGES WRAPPER ================== */',
  slice(168, 177),
  '/* ================== FOOTER ================== */',
  slice(1388, 1499),
  '/* ================== CART DRAWER ================== */',
  slice(1795, 1961),
].join('\n');

// components.css = FEATURES (447–511), PRODUCTS card (512–642), FAQ (745–789),
//                  NOTICE+TOAST (1500–1528), LOADING (1729–1744), BACK BTN (1745–1794),
//                  product-card enhancements + use-case tags + card-level size (2753–3108)
const components = [
  '/* ================== FEATURES ================== */',
  slice(447, 511),
  '/* ================== PRODUCT CARD ================== */',
  slice(512, 642),
  '/* ================== FAQ ================== */',
  slice(745, 789),
  '/* ================== NOTICE + TOAST ================== */',
  slice(1500, 1528),
  '/* ================== LOADING ================== */',
  slice(1729, 1744),
  '/* ================== BACK BTN ================== */',
  slice(1745, 1794),
  '/* ================== PRODUCT CARD ENHANCEMENTS / USE CASES / CARD SIZE PICKER ================== */',
  slice(2753, 3108),
].join('\n');

// pages.css = everything page-specific not covered by layout/components
const pages = [
  '/* ================== HERO ================== */',
  slice(178, 382),
  '/* ================== STATS BAR ================== */',
  slice(383, 411),
  '/* ================== SECTION ================== */',
  slice(412, 446),
  '/* ================== PRODUCT DETAIL (legacy) ================== */',
  slice(643, 744),
  '/* ================== PREORDER ================== */',
  slice(790, 1007),
  '/* ================== ABOUT ================== */',
  slice(1008, 1102),
  '/* ================== TRUST ================== */',
  slice(1103, 1143),
  '/* ================== TESTIMONIALS ================== */',
  slice(1144, 1198),
  '/* ================== CONTACT ================== */',
  slice(1199, 1257),
  '/* ================== ADMIN ================== */',
  slice(1258, 1387),
  '/* ================== CTA SECTION ================== */',
  slice(1529, 1541),
  '/* ================== PRODUCT DETAIL PAGE (Amazon style) ================== */',
  slice(1962, 2115),
  '/* ================== PDP SIDEBAR ================== */',
  slice(2116, 2225),
  '/* ================== SPECS TABLE ================== */',
  slice(2226, 2276),
  '/* ================== AUTH PAGE ================== */',
  slice(2277, 2356),
  '/* ================== CHECKOUT ================== */',
  slice(2357, 2484),
  '/* ================== PAYMENT METHODS ================== */',
  slice(2485, 2507),
  '/* ================== ORDER SUMMARY SIDEBAR ================== */',
  slice(2508, 2581),
  '/* ================== ACCOUNT NAV ================== */',
  slice(2582, 2629),
  '/* ================== ACCOUNT PAGE ================== */',
  slice(2630, 2692),
  '/* ================== ORDER SUCCESS ================== */',
  slice(2693, 2752),
].join('\n');

// responsive.css = all @media blocks (1542–1728)
const responsive = slice(1542, 1728);

function write(name, contents) {
  const out = path.join(CSS, name);
  fs.writeFileSync(out, contents.replace(/\s+$/,'') + '\n');
  console.log(`wrote ${name}: ${(contents.length/1024).toFixed(1)} KB`);
}

write('base.css', base);
write('layout.css', layout);
write('components.css', components);
write('pages.css', pages);
write('responsive.css', responsive);

// Sanity: total bytes should roughly equal the original <style> contents.
const totalOut = base.length + layout.length + components.length + pages.length + responsive.length;
const totalIn  = lines.slice(styleOpen + 1, styleClose).join('\n').length;
console.log(`\ntotal slice bytes: ${totalOut}, original <style> bytes: ${totalIn}`);
console.log(`delta: ${totalOut - totalIn} (negative = lost, positive = added via section comments)`);
