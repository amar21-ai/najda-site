// ================================================================
// RENDER PRODUCTS — cards on Home + Products + PDP related
// ================================================================
const CARD_SIZES = {};

function setCardSize(productId, size, btn) {
  CARD_SIZES[productId] = size;
  document.querySelectorAll(`.card-size-btn[data-pid="${productId}"]`).forEach(b => {
    b.classList.toggle('selected', b.dataset.size === size);
  });
  const lbl = document.getElementById(`card-size-lbl-${productId}`);
  if (lbl) lbl.innerHTML = `Size: <strong>${size}</strong>`;
}

function getSelectedCardSize(productId) {
  return CARD_SIZES[productId] || null;
}

function renderProducts(containerId, products) {
  const el = document.getElementById(containerId);
  if (!el) return;
  // Filter out hidden products (visible: false in products.json)
  const visible = products.filter(p => p.visible !== false);
  el.innerHTML = visible.map(p => {
    const cardVisual = p.cardImage
      ? `<img class="product-img-photo" src="${p.cardImage}" alt="${p.name}" />`
      : `<img class="product-img-symbol" src="/assets/images/brand/najda-symbol-cradle-transparent.svg" alt="" style="width:42%;opacity:0.7" />`;

    const sizeRow = p.sizes ? `
      <div class="card-size-row">
        <span class="card-size-label" id="card-size-lbl-${p.id}">Size: <strong>${CARD_SIZES[p.id]||'—'}</strong></span>
        ${p.sizes.map(s=>`<button class="card-size-btn${(CARD_SIZES[p.id]===s)?' selected':''}" data-pid="${p.id}" data-size="${s}" onclick="setCardSize('${p.id}','${s}',this)">${s}</button>`).join('')}
      </div>` : '';

    const subscriptionLabel = p.subscriptionUSD
      ? `<span>+ $${p.subscriptionUSD}/mo service</span>`
      : `<span>— pre-order</span>`;
    // Per-product card-image background:
    //   - cardImageBg: "white" → for product photos shot on a white studio background (e.g. jacket)
    //   - default → navy-mid, blends with bracelet shots that have dark studio backgrounds
    const cardBg = p.cardImageBg === 'white' ? '#ffffff' : 'var(--navy-mid)';
    return `
    <div class="product-card">
      <div class="product-img" style="${p.cardImage?`background:${cardBg};padding:0;`:''}">
        ${cardVisual}
        <div class="product-badge">Pre-order</div>
      </div>
      <div class="product-info">
        <div class="product-name">${p.name}</div>
        <div class="product-desc">${p.shortDesc}</div>
        <ul class="product-features">${p.features.slice(0,4).map(f=>`<li>${f}</li>`).join('')}</ul>
        <div class="product-cta-block">
          ${sizeRow}
          <div class="product-price">${getPriceLabel(p)} ${subscriptionLabel}</div>
          <div class="product-btns">
            <button class="btn-sm btn-teal" onclick="pdpQuickBuy('${p.id}')">Buy now</button>
            <button class="btn-sm btn-add-cart" onclick="addToCart('${p.id}',1)">Add to cart</button>
            <button class="btn-sm btn-ghost" onclick="showProductDetail('${p.id}')">Details</button>
          </div>
        </div>
      </div>
    </div>`;
  }).join('');
}

function pdpQuickBuy(productId) {
  CART = [];
  const p = getProduct(productId); if (!p) return;
  CART.push({ id: p.id, name: p.name, emoji: p.emoji, price: getPriceLabel(p), priceNum: getPriceNum(p), qty: 1 });
  saveCart(); startCheckout();
}

function preorderProduct(productId) {
  showPage('products');
}
