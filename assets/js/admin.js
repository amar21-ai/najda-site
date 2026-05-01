// ================================================================
// ADMIN DASHBOARD — reads from Supabase
// ================================================================
let adminFilter = 'all';

async function renderAdmin() {
  const container = document.getElementById('admin-stats');
  container.innerHTML = '<div style="color:var(--muted);font-size:0.85rem">Loading…</div>';

  // DB-side admin gate. The check in nav.js only hides the menu — anyone
  // can still call renderAdmin() from DevTools. The real defense is RLS
  // (which should already block non-admins from reading other users' orders),
  // but we layer a fresh DB read of `is_admin` as a second gate so the
  // dashboard never even paints for a non-admin.
  try {
    const u = (typeof AUTH !== 'undefined') ? AUTH.getCurrentUser() : null;
    if (!u) {
      container.innerHTML = '<div style="color:var(--danger);font-size:0.85rem">Not signed in.</div>';
      if (typeof showPage === 'function') showPage('home');
      return;
    }
    const rows = await SB.get('najda_users', `id=eq.${encodeURIComponent(u.id)}&select=is_admin&limit=1`);
    if (!rows || !rows[0] || rows[0].is_admin !== true) {
      container.innerHTML = '<div style="color:var(--danger);font-size:0.85rem">Access denied.</div>';
      if (typeof showToast === 'function') showToast('You do not have access to this page.', 'error');
      if (typeof showPage === 'function') showPage('home');
      return;
    }
  } catch (e) {
    container.innerHTML = '<div style="color:var(--danger);font-size:0.85rem">Failed to verify access.</div>';
    return;
  }

  try {
    const orders = await SB.get('orders','select=*,order_items(product_slug,quantity)&order=created_at.desc');
    const braceletOrders = orders.filter(o=>(o.order_items||[]).some(i=>i.product_slug==='bracelet'));
    const jacketOrders   = orders.filter(o=>(o.order_items||[]).some(i=>i.product_slug==='jacket'));
    const totalUnits     = orders.reduce((a,o)=>(o.order_items||[]).reduce((b,i)=>b+i.quantity,a),0);
    container.innerHTML = `
      <div class="admin-stat"><span class="admin-stat-num">${orders.length}</span><div class="admin-stat-label">Total Orders</div></div>
      <div class="admin-stat"><span class="admin-stat-num">${totalUnits}</span><div class="admin-stat-label">Total Units</div></div>
      <div class="admin-stat"><span class="admin-stat-num">${braceletOrders.length}</span><div class="admin-stat-label">Bracelet Orders</div></div>
      <div class="admin-stat"><span class="admin-stat-num">${jacketOrders.length}</span><div class="admin-stat-label">Life Jacket Orders</div></div>`;
    window._adminOrders = orders;
    filterOrders();
  } catch(err) {
    container.innerHTML = '<div style="color:var(--danger);font-size:0.85rem">Failed to load orders.</div>';
  }
}

function filterOrders() {
  const orders = window._adminOrders || [];
  const q = (document.getElementById('admin-search')||{}).value?.toLowerCase()||'';
  const filtered = orders.filter(o=>{
    const items = o.order_items||[];
    const matchFilter = adminFilter==='all'||items.some(i=>i.product_slug===adminFilter);
    const matchSearch = !q||o.shipping_name?.toLowerCase().includes(q)||o.shipping_email?.toLowerCase().includes(q)||o.ref_code?.toLowerCase().includes(q)||o.shipping_country?.toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });
  const tbody = document.getElementById('orders-tbody');
  const noOrders = document.getElementById('no-orders');
  if (!filtered.length) { tbody.innerHTML=''; noOrders.style.display='block'; return; }
  noOrders.style.display='none';
  tbody.innerHTML = filtered.map(o=>{
    const items = o.order_items||[];
    const totalQty = items.reduce((a,i)=>a+i.quantity,0);
    const itemNames = items.map(i=>getProduct(i.product_slug)?.name||i.product_slug).join(', ');
    return `<tr onclick="showOrderDetail('${esc(o.id)}')" style="cursor:pointer">
      <td style="color:var(--teal);font-size:.78rem;font-family:'Inter',sans-serif">${esc(o.ref_code)}</td>
      <td class="td-name">${esc(o.shipping_name)}</td>
      <td style="font-size:.82rem">${esc(o.shipping_email)}</td>
      <td>${esc(o.shipping_country)}</td>
      <td style="font-size:.82rem">${esc(itemNames)}</td>
      <td style="text-align:center;font-weight:600;color:var(--teal)">${totalQty}</td>
      <td><span class="status-badge status-preorder" style="text-transform:capitalize">${esc(String(o.status||'').replace(/_/g,' '))}</span></td>
      <td style="font-size:.78rem;color:var(--muted)">${esc(new Date(o.created_at).toLocaleDateString())}</td>
    </tr>`;
  }).join('');
}

function setFilter(f,btn) {
  adminFilter=f;
  document.querySelectorAll('.admin-filter-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active'); filterOrders();
}

function showOrderDetail(orderId) {
  const orders = window._adminOrders||[];
  const o = orders.find(x=>x.id===orderId); if(!o) return;
  const items = o.order_items||[];
  const panel = document.getElementById('order-detail-panel');
  document.getElementById('order-detail-content').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem">
      <div><div class="spec-label">Reference</div><div class="spec-val" style="color:var(--teal)">${esc(o.ref_code)}</div></div>
      <div><div class="spec-label">Date</div><div class="spec-val">${esc(new Date(o.created_at).toLocaleString())}</div></div>
      <div><div class="spec-label">Type</div><div class="spec-val" style="text-transform:capitalize">${esc(o.order_type)}</div></div>
      <div><div class="spec-label">Status</div><div class="spec-val"><span class="status-badge status-preorder" style="text-transform:capitalize">${esc(String(o.status||'').replace(/_/g,' '))}</span></div></div>
      <div><div class="spec-label">Name</div><div class="spec-val">${esc(o.shipping_name)}</div></div>
      <div><div class="spec-label">Email</div><div class="spec-val">${esc(o.shipping_email)}</div></div>
      <div><div class="spec-label">Phone</div><div class="spec-val">${esc(o.shipping_phone||'—')}</div></div>
      <div><div class="spec-label">Country</div><div class="spec-val">${esc(o.shipping_country)}</div></div>
      <div><div class="spec-label">City</div><div class="spec-val">${esc(o.shipping_city)}</div></div>
      <div><div class="spec-label">Company</div><div class="spec-val">${esc(o.shipping_company||'—')}</div></div>
      <div style="grid-column:1/-1"><div class="spec-label">Address</div><div class="spec-val">${esc(o.shipping_address)}</div></div>
      <div><div class="spec-label">Payment</div><div class="spec-val">${esc(o.payment_method)}</div></div>
      <div><div class="spec-label">Total</div><div class="spec-val" style="color:var(--teal);font-family:'Inter',sans-serif;font-size:1.1rem">$${esc(o.total_amount)}</div></div>
      <div style="grid-column:1/-1"><div class="spec-label">Items</div><div class="spec-val">${items.map(i=>`${esc(getProduct(i.product_slug)?.name||i.product_slug)} × ${esc(i.quantity)}`).join('<br>')}</div></div>
      ${o.notes?`<div style="grid-column:1/-1"><div class="spec-label">Notes</div><div class="spec-val">${esc(o.notes)}</div></div>`:''}
    </div>`;
  panel.style.display='block';
  panel.scrollIntoView({behavior:'smooth',block:'nearest'});
}

function exportCSV() {
  const orders = window._adminOrders||[];
  if (!orders.length) { showToast('No orders to export.',''); return; }
  const headers = ['Ref','Type','Status','Name','Email','Phone','Country','City','Company','Address','Items','Total','Payment','Date'];
  const rows = orders.map(o=>{
    const items=(o.order_items||[]).map(i=>`${i.product_slug}x${i.quantity}`).join('; ');
    return [o.ref_code,o.order_type,o.status,o.shipping_name,o.shipping_email,o.shipping_phone||'',o.shipping_country,o.shipping_city,o.shipping_company||'',o.shipping_address,items,o.total_amount,o.payment_method,new Date(o.created_at).toLocaleString()];
  });
  const csv=[headers,...rows].map(r=>r.map(v=>'"'+(v||'').toString().replace(/"/g,'""')+'"').join(',')).join('\n');
  const a=document.createElement('a');
  a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);
  a.download='najda_orders_'+Date.now()+'.csv'; a.click();
  showToast('CSV exported successfully!','success');
}
