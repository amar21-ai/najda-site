// ================================================================
// CART — session only (localStorage), not stored in DB
// ================================================================
let CART = [];

function loadCart() {
  try { CART = JSON.parse(localStorage.getItem('najda_cart') || '[]'); } catch(e) { CART = []; }
  updateCartUI();
}
function saveCart() { localStorage.setItem('najda_cart', JSON.stringify(CART)); updateCartUI(); }

function addToCartWithSize(productId, qty, size) {
  qty = parseInt(qty) || 1;
  const p = getProduct(productId); if (!p) return;
  const itemId = size ? productId + '_' + size : productId;
  const sizeLabel = size ? ` — Size ${size}` : '';
  const existing = CART.find(i => i.id === itemId);
  if (existing) { existing.qty = Math.min(99, existing.qty + qty); }
  else { CART.push({ id: itemId, name: p.name + sizeLabel, emoji: p.emoji, price: getPriceLabel(p), priceNum: getPriceNum(p), qty, size }); }
  saveCart();
  showToast(p.name + (size ? ` (${size})` : '') + ' added to cart!', 'success');
  openCart();
}

function addToCart(productId, qty) {
  qty = parseInt(qty) || 1;
  const existing = CART.find(i => i.id === productId);
  if (existing) { existing.qty = Math.min(99, existing.qty + qty); }
  else { const p = getProduct(productId); if (!p) return; CART.push({ id: productId, name: p.name, emoji: p.emoji, price: getPriceLabel(p), priceNum: getPriceNum(p), qty }); }
  saveCart();
  showToast(getProduct(productId)?.name + ' added to cart!', 'success');
  openCart();
}
function removeFromCart(productId) { CART = CART.filter(i => i.id !== productId); saveCart(); renderCartItems(); }
function updateCartQty(productId, delta) {
  const item = CART.find(i => i.id === productId);
  if (!item) return;
  item.qty = Math.max(1, Math.min(99, item.qty + delta));
  saveCart(); renderCartItems();
}
// Cart items keep a snapshot of priceNum at add-time, but rendering and
// totals must reflect the *current* currency selection, so we resolve the
// underlying product on every read. Falls back to the snapshot if the
// product has been removed from PRODUCTS (defensive — shouldn't happen).
function _resolveCartProduct(item) {
  const baseId = item.size && item.id.endsWith('_' + item.size)
    ? item.id.slice(0, -(item.size.length + 1))
    : item.id;
  return getProduct(baseId);
}
function getItemPrice(item) {
  const p = _resolveCartProduct(item);
  return p ? getPriceNum(p) : (item.priceNum || 0);
}
function getItemPriceLabel(item) {
  const p = _resolveCartProduct(item);
  return p ? getPriceLabel(p) : (item.price || '');
}
function getCartTotal() { return CART.reduce((sum, i) => sum + (getItemPrice(i) * i.qty), 0); }
function getCartCount() { return CART.reduce((sum, i) => sum + i.qty, 0); }

function updateCartUI() {
  const count = getCartCount();
  const badge = document.getElementById('cart-badge');
  const mobileCount = document.getElementById('mobile-cart-count');
  if (badge) { badge.textContent = count; badge.classList.toggle('hidden', count === 0); }
  if (mobileCount) mobileCount.textContent = count;
}

function openCart() {
  document.getElementById('cart-overlay').classList.add('open');
  document.getElementById('cart-drawer').classList.add('open');
  document.body.style.overflow = 'hidden';
  renderCartItems();
}
function closeCart() {
  document.getElementById('cart-overlay').classList.remove('open');
  document.getElementById('cart-drawer').classList.remove('open');
  document.body.style.overflow = '';
}

function renderCartItems() {
  const list = document.getElementById('cart-items-list');
  const footer = document.getElementById('cart-footer');
  if (!list) return;
  if (!CART.length) {
    list.innerHTML = '<div class="cart-empty"><div class="cart-empty-icon">🛒</div><p>Your cart is empty.</p><p style="margin-top:0.5rem;font-size:0.82rem">Add a product to get started.</p></div>';
    if (footer) footer.style.display = 'none';
    return;
  }
  list.innerHTML = CART.map(item => `
    <div class="cart-item">
      <div class="cart-item-emoji">${item.emoji || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="6"/><path d="M12 4v2M12 18v2"/></svg>'}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${esc(item.name)}</div>
        <div class="cart-item-price">${esc(getItemPriceLabel(item))}</div>
        <div class="cart-item-controls">
          <button class="ci-qty-btn" onclick="updateCartQty('${esc(item.id)}',-1)">−</button>
          <span class="ci-qty">${esc(item.qty)}</span>
          <button class="ci-qty-btn" onclick="updateCartQty('${esc(item.id)}',1)">+</button>
        </div>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart('${esc(item.id)}')" title="Remove">✕</button>
    </div>`).join('');
  document.getElementById('cart-subtotal-val').textContent = fmtMoney(getCartTotal());
  if (footer) footer.style.display = 'block';
}

function startCheckout() {
  if (!CART.length) { showToast('Your cart is empty.', 'error'); return; }
  closeCart();
  const user = AUTH.getCurrentUser();
  if (!user) {
    authRedirectToCheckout = true;
    document.getElementById('auth-checkout-banner').style.display = 'block';
    showPage('auth'); switchAuthTab('login');
  } else { showPage('checkout'); initCheckout(); }
}
