// ================================================================
// CURRENCY SYSTEM — Egypt (EGP) or Global (USD)
// FX table + base price come from window.NAJDA_CONFIG
// ================================================================
let CURRENCY = localStorage.getItem('najda_currency') || 'EGP';
const FX = NAJDA_CONFIG.FX;
const BASE_PRICE_EGP = NAJDA_CONFIG.BASE_PRICE_EGP;

function getActiveFX()  { return FX[CURRENCY] || FX.EGP; }
function getPriceNum(p) { return CURRENCY === 'EGP' ? p.priceEGP : p.priceUSD; }
function getPriceLabel(p) {
  return CURRENCY === 'EGP'
    ? 'EGP ' + p.priceEGP.toLocaleString('ar-EG')
    : '$' + p.priceUSD;
}
function fmtMoney(num) {
  return CURRENCY === 'EGP'
    ? 'EGP ' + Number(num).toLocaleString('ar-EG')
    : '$' + Number(num).toLocaleString('en-US');
}
function getCodFee()       { return getActiveFX().cod; }
function getCurrencyCode() { return CURRENCY; }

function setCurrency(cur) {
  CURRENCY = cur;
  localStorage.setItem('najda_currency', cur);
  _updateCurrencyUI(cur);

  // Re-render everything that shows prices
  renderProducts('home-products', PRODUCTS);
  renderProducts('all-products',  PRODUCTS);
  if (typeof currentPdpProduct !== 'undefined' && currentPdpProduct) showProductDetail(currentPdpProduct.id);
  renderCartItems();
  renderCheckoutSummary();
  updateCartUI();

  // Flip checkout COD note
  const codNote = document.getElementById('cod-currency-note');
  if (codNote) codNote.textContent =
    cur === 'EGP'
      ? 'متاح في جميع أنحاء مصر. رسوم التحصيل النقدي: EGP 250.'
      : 'Available in Egypt, Saudi Arabia, UAE, Jordan and Kuwait. Handling fee: $5.';
}

function _updateCurrencyUI(cur) {
  const isEGP = cur === 'EGP';
  const flagEl = document.getElementById('cur-flag');
  const codeEl = document.getElementById('cur-code');
  if (flagEl) flagEl.textContent = isEGP ? '🇪🇬' : '🌍';
  if (codeEl) codeEl.textContent = isEGP ? 'EGP' : 'USD';
  const optEGP = document.getElementById('cur-opt-egp');
  const optUSD = document.getElementById('cur-opt-usd');
  if (optEGP) optEGP.classList.toggle('selected', isEGP);
  if (optUSD) optUSD.classList.toggle('selected', !isEGP);
}

function toggleCurrencyDropdown() {
  const trigger  = document.getElementById('currency-trigger');
  const dropdown = document.getElementById('currency-dropdown');
  if (!trigger || !dropdown) return;
  if (dropdown.classList.contains('open')) {
    dropdown.classList.remove('open');
    trigger.classList.remove('open');
  } else {
    dropdown.classList.add('open');
    trigger.classList.add('open');
  }
}

function closeCurrencyDropdown() {
  const trigger  = document.getElementById('currency-trigger');
  const dropdown = document.getElementById('currency-dropdown');
  if (trigger)  trigger.classList.remove('open');
  if (dropdown) dropdown.classList.remove('open');
}

// Close when clicking outside
document.addEventListener('click', function(e) {
  const wrap = document.getElementById('currency-select-wrap');
  if (wrap && !wrap.contains(e.target)) closeCurrencyDropdown();
});

// Restore saved preference on load
function initCurrency() {
  const saved = localStorage.getItem('najda_currency') || 'EGP';
  CURRENCY = saved;
  _updateCurrencyUI(saved);
}
