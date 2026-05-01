// ================================================================
// CHECKOUT — saves order + order_items to Supabase
// ================================================================
let checkoutStep = 1;
let selectedPayment = 'card';

function initCheckout() {
  checkoutStep = 1; selectedPayment = 'card';
  goToCheckoutStep(1);
  renderCheckoutSummary();
  prefillFromUser();
  updateCheckoutAccountNote();
  document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected'));
  const firstOpt = document.querySelector('.payment-option');
  if (firstOpt) firstOpt.classList.add('selected');
  document.getElementById('card-fields').style.display = 'flex';
  document.getElementById('bank-fields').style.display = 'none';
  document.getElementById('cod-fields').style.display  = 'none';
}

function prefillFromUser() {
  const user = AUTH.getCurrentUser();
  if (!user) return;
  const nameEl  = document.getElementById('co-name');
  const emailEl = document.getElementById('co-email');
  if (nameEl  && !nameEl.value)  nameEl.value  = user.name  || '';
  if (emailEl && !emailEl.value) emailEl.value = user.email || '';
}

function updateCheckoutAccountNote() {
  const user = AUTH.getCurrentUser();
  const noteIcon = document.getElementById('checkout-account-note-icon');
  const noteText = document.getElementById('checkout-account-note-text');
  if (!noteIcon || !noteText) return;
  if (user) {
    noteIcon.textContent = '✅';
    noteText.textContent = 'Signed in as ' + user.email + '. Your order will be saved to your account.';
  } else {
    noteIcon.textContent = '👤';
    noteText.innerHTML = 'Continuing as guest. <span style="color:var(--teal);cursor:pointer" onclick="authRedirectToCheckout=false;showPage(\'auth\');switchAuthTab(\'login\')">Sign in</span> to save your order history.';
  }
}

function goToCheckoutStep(step) {
  checkoutStep = step;
  [1,2,3].forEach(i => {
    document.getElementById('checkout-panel-' + i).classList.toggle('active', i === step);
    const s = document.getElementById('cstep-' + i);
    s.classList.remove('active','done');
    if (i === step) s.classList.add('active');
    else if (i < step) s.classList.add('done');
    const circle = s.querySelector('.step-circle');
    if (circle) circle.textContent = i < step ? '✓' : i;
  });
  window.scrollTo(0,0);
}

function checkoutStep1Next() {
  let valid = true;
  const vf = (id, errId, check) => { const el = document.getElementById(id); const err = document.getElementById(errId); if (!el||!err) return; const ok = check(el.value); el.classList.toggle('error',!ok); err.classList.toggle('show',!ok); if(!ok) valid=false; };
  vf('co-name','coerr-name',v=>v.trim().length>=2);
  vf('co-email','coerr-email',v=>isEmail(v));
  vf('co-phone','coerr-phone',v=>isPhone(v));
  vf('co-country','coerr-country',v=>v!=='');
  vf('co-city','coerr-city',v=>v.trim().length>=2);
  vf('co-address','coerr-address',v=>v.trim().length>=5);
  if (!valid) { showToast('Please fill in all required fields.', 'error'); return; }
  goToCheckoutStep(2);
}

function selectPayment(method, el) {
  selectedPayment = method;
  document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('card-fields').style.display = method === 'card' ? 'flex' : 'none';
  document.getElementById('bank-fields').style.display = method === 'bank' ? 'block' : 'none';
  document.getElementById('cod-fields').style.display  = method === 'cod'  ? 'block' : 'none';
  document.getElementById('cod-fee-row').style.display = method === 'cod'  ? 'flex'  : 'none';
  renderCheckoutSummary();
}

function formatCardNumber(el) { let v = el.value.replace(/\D/g,'').substring(0,16); el.value = v.replace(/(.{4})/g,'$1 ').trim(); }
function formatExpiry(el) { let v = el.value.replace(/\D/g,'').substring(0,4); if(v.length>=2) v=v.substring(0,2)+'/'+v.substring(2); el.value=v; }

function checkoutStep2Next() {
  if (selectedPayment === 'card') {
    let valid = true;
    const vf = (id,errId,check) => { const el=document.getElementById(id); const err=document.getElementById(errId); if(!el||!err) return; const ok=check(el.value); el.classList.toggle('error',!ok); err.classList.toggle('show',!ok); if(!ok) valid=false; };
    vf('card-name','caerr-name',v=>v.trim().length>=2);
    vf('card-number','caerr-number',v=>v.replace(/\s/g,'').length>=13);
    vf('card-expiry','caerr-expiry',v=>/^\d{2}\/\d{2}$/.test(v));
    vf('card-cvv','caerr-cvv',v=>v.length>=3);
    if (!valid) { showToast('Please complete your card details.', 'error'); return; }
  }
  buildReview(); goToCheckoutStep(3);
}

function buildReview() {
  const name = document.getElementById('co-name').value;
  const email = document.getElementById('co-email').value;
  const phone = document.getElementById('co-phone').value;
  const country = document.getElementById('co-country').value;
  const city = document.getElementById('co-city').value;
  const address = document.getElementById('co-address').value;
  const company = document.getElementById('co-company').value;
  document.getElementById('review-shipping').innerHTML = `<strong style="color:var(--white)">${esc(name)}</strong>${company?' · '+esc(company):''}<br>${esc(email)}<br>${esc(phone)}<br>${esc(address)}, ${esc(city)}, ${esc(country)}`;
  const payLabels = { card:'💳 Credit / Debit Card', bank:'🏦 Bank Transfer', cod:'💵 Cash on Delivery' };
  document.getElementById('review-payment').textContent = payLabels[selectedPayment] || selectedPayment;
  const codFee = selectedPayment==='cod' ? getCodFee() : 0;
  const subtotal = getCartTotal(), total = subtotal + codFee;
  document.getElementById('review-subtotal').textContent = fmtMoney(subtotal);
  document.getElementById('review-total').textContent = fmtMoney(total);
  document.getElementById('cod-fee-row').style.display = selectedPayment==='cod'?'flex':'none';
  document.getElementById('review-items').innerHTML = CART.map(item=>`
    <div style="display:flex;gap:0.85rem;align-items:center;padding:0.75rem 0;border-bottom:1px solid var(--border)">
      <div style="width:36px;height:36px;border:1px solid var(--border-strong);border-radius:4px;display:inline-flex;align-items:center;justify-content:center;color:var(--amber);flex-shrink:0">
        ${item.emoji || '<svg viewBox=&quot;0 0 24 24&quot; width=&quot;18&quot; height=&quot;18&quot; fill=&quot;none&quot; stroke=&quot;currentColor&quot; stroke-width=&quot;1.5&quot; stroke-linecap=&quot;round&quot; stroke-linejoin=&quot;round&quot;><circle cx=&quot;12&quot; cy=&quot;12&quot; r=&quot;6&quot;/></svg>'}
      </div>
      <div style="flex:1"><div style="font-size:0.9rem;font-weight:600;color:var(--white)">${esc(item.name)}</div><div style="font-size:0.78rem;color:var(--muted)">Qty: ${esc(item.qty)}</div></div>
      <div class="tabular" style="font-size:0.92rem;font-weight:700;color:var(--white);letter-spacing:-0.01em">${fmtMoney(getItemPrice(item)*item.qty)}</div>
    </div>`).join('');
}

function renderCheckoutSummary() {
  const container = document.getElementById('checkout-summary-items');
  if (!container) return;
  container.innerHTML = CART.map(item=>`
    <div class="order-summary-item">
      <div class="osi-emoji">${item.emoji || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="6"/><path d="M12 4v2M12 18v2"/></svg>'}<div class="osi-qty-badge">${esc(item.qty)}</div></div>
      <div class="osi-info"><div class="osi-name">${esc(item.name)}</div></div>
      <div class="osi-price">${fmtMoney(getItemPrice(item)*item.qty)}</div>
    </div>`).join('');
  const _codFee = selectedPayment==='cod' ? getCodFee() : 0;
  const _subtotal = getCartTotal();
  const subEl = document.getElementById('ost-subtotal');
  const totEl = document.getElementById('ost-total');
  if (subEl) subEl.textContent = fmtMoney(_subtotal);
  if (totEl) totEl.textContent = fmtMoney(_subtotal + _codFee);
}

async function placeOrder() {
  const btn = document.getElementById('place-order-btn');
  const txt = document.getElementById('place-order-text');
  const spin = document.getElementById('place-order-spinner');
  btn.disabled = true; txt.style.display='none'; spin.style.display='inline-block';

  const user    = AUTH.getCurrentUser();
  const ref     = 'NJD-' + Math.random().toString(36).substring(2,8).toUpperCase();
  const name    = document.getElementById('co-name').value.trim();
  const email   = document.getElementById('co-email').value.trim();
  const phone   = document.getElementById('co-phone').value.trim();
  const country = document.getElementById('co-country').value;
  const city    = document.getElementById('co-city').value.trim();
  const state   = document.getElementById('co-state').value.trim();
  const postal  = document.getElementById('co-postal').value.trim();
  const address = document.getElementById('co-address').value.trim();
  const company = document.getElementById('co-company').value.trim();
  const notes   = document.getElementById('co-notes').value.trim();
  const subtotal = getCartTotal();
  const codFee  = selectedPayment === 'cod' ? getCodFee() : 0;
  const total   = subtotal + codFee;
  const payLabels = { card:'Credit/Debit Card', bank:'Bank Transfer', cod:'Cash on Delivery' };
  const cartSnapshot = [...CART];

  try {
    let addressId = null;
    if (user) {
      const addrData = await SB.post('customer_addresses', {
        user_id: user.id, label: 'Shipping',
        full_name: name, phone,
        address_line1: address, city, state: state||null,
        postal_code: postal||null, country, is_default: false,
      });
      addressId = addrData[0]?.id || null;
    }

    const productRows = await SB.get('products', 'select=id,slug');
    const productIdMap = {};
    (productRows || []).forEach(p => { productIdMap[p.slug] = p.id; });

    const orderData = await SB.post('orders', {
      ref_code: ref,
      user_id: user?.id || null,
      address_id: addressId,
      order_type: 'preorder',
      status: 'received',
      payment_method: selectedPayment,
      payment_status: selectedPayment === 'bank' || selectedPayment === 'cod' ? 'pending' : 'pending',
      shipping_name: name, shipping_email: email, shipping_phone: phone,
      shipping_company: company||null, shipping_address: address,
      shipping_city: city, shipping_state: state||null,
      shipping_postal: postal||null, shipping_country: country,
      subtotal, shipping_fee: 0, cod_fee: codFee,
      discount: 0, total_amount: total, currency: getCurrencyCode(),
      notes: notes||null,
    });
    const orderId = orderData[0].id;

    for (const item of cartSnapshot) {
      const productId = productIdMap[item.id];
      if (!productId) throw new Error('Product not found: ' + item.id);
      await SB.post('order_items', {
        order_id: orderId,
        product_id: productId,
        product_name: item.name,
        product_slug: item.id,
        quantity: item.qty,
        unit_price: getItemPrice(item),
        line_total: getItemPrice(item) * item.qty,
        currency: getCurrencyCode(),
      });
    }

    CART = []; saveCart();
    btn.disabled=false; txt.style.display='inline'; spin.style.display='none';

    const itemsSummary = cartSnapshot.map(i=>i.name+' × '+i.qty).join(', ');
    document.getElementById('success-ref-display').textContent = ref;
    document.getElementById('success-customer-name').textContent = name;
    document.getElementById('success-customer-email').textContent = email;
    document.getElementById('success-products').textContent = itemsSummary;
    document.getElementById('success-shipping').textContent = address+', '+city+', '+country;
    document.getElementById('success-payment').textContent = payLabels[selectedPayment]||selectedPayment;
    document.getElementById('success-total').textContent = fmtMoney(total);
    document.getElementById('success-account-btn').style.display = user ? 'inline-flex' : 'none';
    showPage('order-success');
    showToast('Order confirmed! Ref: '+ref, 'success');

    sendOrderConfirmationEmail({
      toEmail:       email,
      toName:        name,
      refCode:       ref,
      cartItems:     cartSnapshot,
      shippingAddr:  address+', '+city+(state?', '+state:'')+', '+country,
      paymentMethod: payLabels[selectedPayment]||selectedPayment,
      codFee:        codFee,
      totalNum:      total,
    });

  } catch(err) {
    // Don't log the err object — order placement carries PII (name, email,
    // address) that could end up in a future Sentry/PostHog capture.
    console.error('Order placement failed');
    btn.disabled=false; txt.style.display='inline'; spin.style.display='none';
    showToast('Something went wrong. Please try again or contact support.', 'error');
  }
}
