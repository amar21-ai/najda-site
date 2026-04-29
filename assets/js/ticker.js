// ================================================================
// LIVE TELEMETRY TICKER — brand made literal
// A pseudo-data strip at the very top of the page. Refreshes every
// 6 seconds (matching the bracelet's actual reporting cadence per
// the brand book). Operational register, never urgent. See motion.md §3.4.
// ================================================================
const TICKER_SAMPLES = [
  { name: 'Layla',  loc: 'Hurghada Coast',     hr: 62, spo2: 98, batt: 19, lat: '27.2574', lon: '33.8129' },
  { name: 'Karim',  loc: 'Marsa Alam Bridge',  hr: 71, spo2: 97, batt: 26, lat: '25.0760', lon: '34.8800' },
  { name: 'Yara',   loc: 'Sharm El Sheikh',    hr: 68, spo2: 99, batt: 14, lat: '27.9158', lon: '34.3300' },
  { name: 'Omar',   loc: 'Lake Bardawil',      hr: 64, spo2: 98, batt: 31, lat: '31.1500', lon: '33.0500' },
];

let _tickerIdx = 0;
let _tickerTimer = null;

function _tickerHTML(s) {
  return `
    <span class="tk-pulse" aria-hidden="true"></span>
    <span class="tk-label">Watching now</span>
    <span class="tk-sep">·</span>
    <span class="tk-name">${s.name}</span>
    <span class="tk-sep">·</span>
    <span class="tk-loc">${s.loc}</span>
    <span class="tk-sep">·</span>
    <span class="tk-data mono"><span class="tk-data-num">${s.hr}</span> bpm</span>
    <span class="tk-sep">·</span>
    <span class="tk-data mono"><span class="tk-data-num">${s.spo2}</span> %&nbsp;O₂</span>
    <span class="tk-sep">·</span>
    <span class="tk-data mono">${s.batt}h&nbsp;battery</span>
    <span class="tk-sep">·</span>
    <span class="tk-coord mono">${s.lat}°N&nbsp;/&nbsp;${s.lon}°E</span>
  `;
}

function initTicker() {
  const slot = document.getElementById('ticker-slot');
  if (!slot) return;
  slot.innerHTML = `
    <div class="ticker" role="status" aria-label="Live demonstration of NAJDA telemetry">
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
