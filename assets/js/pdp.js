// ================================================================
// PRODUCT DETAIL PAGE
// ================================================================
let currentPdpProduct = null;

// Gallery media switcher
function pdpSelectMedia(idx) {
  [0,1,2,3,4].forEach(i => {
    const el = document.getElementById('pdp-media-' + i);
    const th = document.getElementById('pdp-thumb-' + i);
    if (el) el.classList.toggle('active', i === idx);
    if (th) th.classList.toggle('active', i === idx);
    if (i === 4 && i !== idx && el && el.pause) el.pause();
  });
}

function showProductDetail(productId, opts) {
  const p = getProduct(productId);
  if (!p) return;
  currentPdpProduct = p;
  document.getElementById('pdp-bread-name').textContent = p.name;

  // URL: /products/<productId>. Skipped when invoked from popstate /
  // initial-route (the URL is already correct in those cases).
  if (!opts || opts.skipUrlUpdate !== true) {
    const path = '/products/' + encodeURIComponent(productId);
    if (window.location.pathname !== path) {
      history.pushState({ page: 'detail', productId }, '', path);
    }
  }

  const thumbsEl   = document.getElementById('pdp-thumbs');
  const fallbackEl = document.getElementById('pdp-emoji-fallback');
  const emojiEl    = document.getElementById('pdp-emoji');
  const mediaEls   = [0,1,2,3,4].map(i => document.getElementById('pdp-media-' + i));
  const thumbEls   = [0,1,2,3,4].map(i => document.getElementById('pdp-thumb-' + i));

  const media = p.media || [];
  if (media.length > 0) {
    // Photo gallery mode — drive all slots from p.media[]
    const imgSlots = [0,1,2,3];       // slots 0-3 are <img>
    const videoSlot = 4;               // slot 4 is <video>
    let imgIdx = 0, usedSlots = [];

    // Reset: hide everything first
    mediaEls.forEach(el => { if (el) { el.classList.remove('active'); el.style.display = 'none'; } });
    thumbEls.forEach(th => { if (th) { th.classList.remove('active'); th.style.display = 'none'; } });

    // Map media items to slots
    for (const item of media) {
      if (item.type === 'video') {
        const v  = mediaEls[videoSlot];
        const th = thumbEls[videoSlot];
        if (v)  { v.src = item.src; v.style.display = ''; }
        if (th) { th.style.display = ''; }
        usedSlots.push(videoSlot);
      } else if (imgIdx < imgSlots.length) {
        const slot = imgSlots[imgIdx];
        const el   = mediaEls[slot];
        const th   = thumbEls[slot];
        if (el) { el.src = item.src; el.alt = item.alt || p.name; el.style.display = ''; }
        if (th) {
          const thImg = th.querySelector('img');
          if (thImg) { thImg.src = item.src; thImg.alt = item.alt || p.name; }
          th.style.display = '';
        }
        usedSlots.push(slot);
        imgIdx++;
      }
    }

    if (fallbackEl) fallbackEl.style.display = 'none';
    if (thumbsEl)   thumbsEl.style.display   = 'flex';
    // Activate the first used slot
    if (usedSlots.length) pdpSelectMedia(usedSlots[0]);
  } else {
    // No media — emoji fallback
    mediaEls.forEach(el => { if(el) { el.classList.remove('active'); el.style.display='none'; } });
    if (fallbackEl) fallbackEl.style.display = 'flex';
    if (emojiEl)    emojiEl.textContent = p.emoji;
    if (thumbsEl)   thumbsEl.style.display = 'none';
  }

  document.getElementById('pdp-title').textContent = p.name;
  document.getElementById('pdp-price').textContent = getPriceLabel(p);
  document.getElementById('pdp-full-desc').textContent = p.fullDesc;
  document.getElementById('pdp-features-list').innerHTML = p.features.map(f=>`<li>${esc(f)}</li>`).join('');
  document.getElementById('pdp-use-cases').innerHTML = p.useCases.map(u=>`<span class="use-case-tag">${esc(u)}</span>`).join('');
  document.getElementById('pdp-sidebar-price').textContent = getPriceLabel(p);
  document.getElementById('pdp-qty-select').value = '1';
  document.getElementById('pdp-specs-table').innerHTML = p.specs.map(s=>`<tr><td>${esc(s.l)}</td><td>${esc(s.v)}</td></tr>`).join('');
  document.getElementById('pdp-faqs').innerHTML = p.faqs.map(f=>`<div class="faq-item"><div class="faq-q" onclick="toggleFaq(this)">${esc(f.q)}<span>+</span></div><div class="faq-a">${esc(f.a)}</div></div>`).join('');

  const sizeSelector = document.getElementById('pdp-size-selector');
  const sizeBtns     = document.getElementById('pdp-size-btns');
  const sizeLbl      = document.getElementById('pdp-selected-size-label');
  if (p.sizes && p.sizes.length > 0) {
    sizeSelector.style.display = 'flex';
    sizeBtns.innerHTML = p.sizes.map(s =>
      `<button class="size-btn" data-size="${esc(s)}" onclick="pdpSelectSize('${esc(s)}',this)">${esc(s)}</button>`
    ).join('');
    if (sizeLbl) sizeLbl.textContent = 'Select a size';
    window._pdpSelectedSize = null;
  } else {
    sizeSelector.style.display = 'none';
    window._pdpSelectedSize = null;
  }

  // Related list — only show if there's at least one *visible* peer
  const peers = PRODUCTS.filter(op => op.id !== productId && op.visible !== false);
  const relatedSection = document.getElementById('pdp-related-section');
  if (peers.length === 0) {
    if (relatedSection) relatedSection.style.display = 'none';
  } else {
    if (relatedSection) relatedSection.style.display = '';
    renderProducts('pdp-related', peers);
  }
  // skipUrlUpdate — showProductDetail already pushed /products/<id> above
  // (or the URL is already correct when this came from popstate).
  showPage('detail', { skipUrlUpdate: true });
}

function pdpSelectSize(size, btn) {
  window._pdpSelectedSize = size;
  document.querySelectorAll('#pdp-size-btns .size-btn').forEach(b => {
    b.classList.toggle('selected', b.dataset.size === size);
  });
  const lbl = document.getElementById('pdp-selected-size-label');
  if (lbl) lbl.textContent = size;
}

function showSizeGuide() {
  showToast('Size Guide: XS=46–50cm, S=50–55cm, M=55–65cm, L=65–75cm, XL=75–90cm, XXL=90–110cm chest.', '');
}

function pdpAddToCart() {
  if (!currentPdpProduct) return;
  if (currentPdpProduct.sizes && !window._pdpSelectedSize) {
    showToast('Please select a size first.', 'error'); return;
  }
  const qty = parseInt(document.getElementById('pdp-qty-select').value)||1;
  addToCartWithSize(currentPdpProduct.id, qty, window._pdpSelectedSize);
}

function pdpBuyNow() {
  if (!currentPdpProduct) return;
  if (currentPdpProduct.sizes && !window._pdpSelectedSize) {
    showToast('Please select a size first.', 'error'); return;
  }
  CART = [];
  const qty = parseInt(document.getElementById('pdp-qty-select').value)||1;
  const p = currentPdpProduct;
  const sizeLabel = window._pdpSelectedSize ? ` — Size ${window._pdpSelectedSize}` : '';
  CART.push({ id: p.id, name: p.name + sizeLabel, emoji: p.emoji, price: getPriceLabel(p), priceNum: getPriceNum(p), qty, size: window._pdpSelectedSize });
  saveCart(); closeCart(); startCheckout();
}
