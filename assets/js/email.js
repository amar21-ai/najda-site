// ================================================================
// EMAIL — Order confirmation via EmailJS
// Credentials and setup are in /config/config.js (NAJDA_CONFIG.EMAILJS)
// Template variables expected: to_name, email, order_id, orders,
// cost, shipping_address, payment_method, from_name, reply_to
// ================================================================
const EMAILJS_SERVICE_ID  = NAJDA_CONFIG.EMAILJS.SERVICE_ID;
const EMAILJS_TEMPLATE_ID = NAJDA_CONFIG.EMAILJS.TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY  = NAJDA_CONFIG.EMAILJS.PUBLIC_KEY;

if (typeof emailjs !== 'undefined') {
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

function sendOrderConfirmationEmail(params) {
  if (typeof emailjs === 'undefined') {
    console.warn('EmailJS not loaded — confirmation email skipped');
    return;
  }
  const ordersArray = (params.cartItems || []).map(item => ({
    name:  item.name,
    units: item.qty,
    price: Number(getItemPrice(item) * item.qty).toFixed(2),
  }));
  const costObj = {
    shipping: params.codFee > 0 ? Number(params.codFee).toFixed(2) : 'Free',
    tax:      '0.00',
    total:    getCurrencyCode() + ' ' + Number(params.totalNum).toFixed(2),
  };
  emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
    email:            params.toEmail,
    to_name:          params.toName,
    order_id:         params.refCode,
    orders:           ordersArray,
    cost:             costObj,
    shipping_address: params.shippingAddr,
    payment_method:   params.paymentMethod,
    from_name:        'NAJDA Maritime Safety',
    reply_to:         NAJDA_CONFIG.CONTACT_EMAIL,
  }).then(() => {
    console.log('Confirmation email sent to', params.toEmail);
  }).catch(err => {
    console.warn('Email send failed (order still saved):', err);
  });
}
