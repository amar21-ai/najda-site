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
  el.innerHTML = products.map(p => {
    const cardVisual = p.cardImage
      ? `<img class="product-img-photo" src="${p.cardImage}" alt="${p.name}" />`
      : `<span style="font-size:5rem">${p.emoji}</span>`;

    const sizeRow = p.sizes ? `
      <div class="card-size-row">
        <span class="card-size-label" id="card-size-lbl-${p.id}">Size: <strong>${CARD_SIZES[p.id]||'—'}</strong></span>
        ${p.sizes.map(s=>`<button class="card-size-btn${(CARD_SIZES[p.id]===s)?' selected':''}" data-pid="${p.id}" data-size="${s}" onclick="setCardSize('${p.id}','${s}',this)">${s}</button>`).join('')}
      </div>` : '';

    return `
    <div class="product-card">
      <div class="product-img" style="${p.cardImage?'background:#fff;padding:0;':''}">
        ${cardVisual}
        <div class="product-badge">⚡ Preorder Open</div>
      </div>
      <div class="product-info">
        <div class="product-name">${p.name}</div>
        <div class="product-desc">${p.shortDesc}</div>
        <ul class="product-features">${p.features.slice(0,4).map(f=>`<li>${f}</li>`).join('')}</ul>
        ${sizeRow}
        <div class="product-price">${getPriceLabel(p)} <span>— Final price at launch</span></div>
        <div class="product-btns">
          <button class="btn-sm btn-teal" onclick="pdpQuickBuy('${p.id}')">⚡ Buy Now</button>
          <button class="btn-sm btn-add-cart" onclick="addToCart('${p.id}',1)">🛒 Add to Cart</button>
          <button class="btn-sm btn-ghost" onclick="showProductDetail('${p.id}')">Details</button>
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
