// ================================================================
// STATUS TICKER — brand-safe rotating product facts
// A thin status strip at the very top of the page that rotates four
// short, factual statements about the product on a 6-second cadence
// (matching the bracelet's intended reporting interval per motion.md §3.4).
//
// Earlier iterations rotated fake personal telemetry (names + biometrics
// + GPS). That presented as real special-category data of identified
// individuals — replaced here with system-level statements that contain
// no personal data and only facts the company has published elsewhere.
// ================================================================
const TICKER_SAMPLES = [
  { label: 'Engineered in', items: [
    { kind: 'name',  text: 'Cairo, Egypt' },
    { kind: 'meta',  text: 'Tested in the Red Sea' },
    { kind: 'meta',  text: 'Launching July 2026' },
  ]},
  { label: 'Satellite uplink', items: [
    { kind: 'data',  text: 'Iridium SBD' },
    { kind: 'meta',  text: 'Sub-3 meter GPS' },
    { kind: 'meta',  text: 'Anywhere on earth' },
  ]},
  { label: 'Certifications', items: [
    { kind: 'data',  text: 'IP68 / 50m' },
    { kind: 'data',  text: 'CE · FCC' },
    { kind: 'data',  text: 'SOLAS-aligned' },
  ]},
  { label: 'Pre-order open', items: [
    { kind: 'name',  text: 'Smart Bracelet' },
    { kind: 'meta',  text: 'From $150' },
    { kind: 'meta',  text: '$10/month satellite service · cancel anytime' },
  ]},
];

let _tickerIdx = 0;
let _tickerTimer = null;

function _tickerHTML(s) {
  const parts = s.items.map(i => {
    const cls = i.kind === 'name' ? 'tk-name'
              : i.kind === 'data' ? 'tk-data mono'
              : 'tk-loc';
    return `<span class="${cls}">${i.text}</span>`;
  }).join('<span class="tk-sep">·</span>');
  return `
    <span class="tk-pulse" aria-hidden="true"></span>
    <span class="tk-label">${s.label}</span>
    <span class="tk-sep">·</span>
    ${parts}
  `;
}

function initTicker() {
  const slot = document.getElementById('ticker-slot');
  if (!slot) return;
  slot.innerHTML = `
    <div class="ticker" role="status" aria-label="NAJDA product status">
      <div class="ticker-inner" id="ticker-inner">${_tickerHTML(TICKER_SAMPLES[0])}</div>
    </div>`;

  if (_tickerTimer) clearInterval(_tickerTimer);
  _tickerTimer = setInterval(() => {
    _tickerIdx = (_tickerIdx + 1) % TICKER_SAMPLES.length;
    const inner = document.getElementById('ticker-inner');
    if (!inner) return;
    inner.style.opacity = '0';
    setTimeout(() => {
      inner.innerHTML = _tickerHTML(TICKER_SAMPLES[_tickerIdx]);
      inner.style.opacity = '1';
    }, 200);
  }, 6000);
}
