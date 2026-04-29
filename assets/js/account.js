// ================================================================
// ACCOUNT PAGE — pulls orders from Supabase
// ================================================================
function renderAccountPage() {
  const user = AUTH.getCurrentUser();
  if (!user) { showPage('auth'); return; }
  document.getElementById('account-avatar').textContent = (user.firstName || user.name)[0].toUpperCase();
  document.getElementById('account-display-name').textContent = user.name;
  document.getElementById('account-display-email').textContent = user.email;
  document.getElementById('acct-name').value = user.name;
  document.getElementById('acct-email').value = user.email;
  renderAccountOrders();
}

async function renderAccountOrders() {
  const user = AUTH.getCurrentUser();
  if (!user) return;
  const container = document.getElementById('account-orders-list');
  container.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--muted)"><div class="spinner" style="border-top-color:var(--teal);border-color:rgba(0,180,216,0.2);margin:0 auto"></div><p style="margin-top:1rem;font-size:0.85rem">Loading your orders…</p></div>';

  try {
    const orders = await SB.get('orders',
      `user_id=eq.${user.id}&select=*,order_items(product_name,product_slug,quantity,unit_price,line_total)&order=created_at.desc`
    );
    if (!orders || orders.length === 0) {
      container.innerHTML = '<div style="background:var(--card-bg);border:1px solid var(--border);border-radius:14px;padding:3rem;text-align:center;color:var(--muted)"><div style="font-size:2.5rem;margin-bottom:1rem">📦</div><p>No orders yet. <span style="color:var(--teal);cursor:pointer" onclick="showPage(\'products\')">Start shopping →</span></p></div>';
      return;
    }
    const statusColors = {
      received:'var(--gold)', confirmed:'var(--teal)', manufacturing:'var(--teal)',
      processing:'var(--teal)', shipped:'var(--success)', delivered:'var(--success)',
      cancelled:'var(--danger)', refunded:'var(--muted)',
    };
    container.innerHTML = orders.map(o => {
      const items = o.order_items || [];
      const emoji = items.map(i => getProduct(i.product_slug)?.emoji || '📦').join('') || '📦';
      const itemsLabel = items.map(i => esc(i.product_name) + ' ×' + esc(i.quantity)).join(', ');
      const statusColor = statusColors[o.status] || 'var(--muted)';
      const typeTag = o.order_type === 'preorder' ? '⚡ Preorder' : '✅ Order';
      return `<div class="account-order-card">
        <div class="aoc-emoji">${emoji}</div>
        <div class="aoc-info">
          <div class="aoc-name">${itemsLabel || '—'}</div>
          <div class="aoc-ref">Ref: <strong style="color:var(--teal)">${esc(o.ref_code)}</strong></div>
          <div class="aoc-meta">${esc(new Date(o.created_at).toLocaleDateString())} · ${esc(o.payment_method)} · ${esc(o.shipping_country)}</div>
        </div>
        <div class="aoc-status">
          <span class="status-badge" style="background:rgba(0,180,216,0.1);border:1px solid rgba(0,180,216,0.2);color:${statusColor}">${typeTag}</span>
          <div style="font-size:0.82rem;color:var(--text-body);margin-top:0.4rem;font-family:'Inter',sans-serif;font-weight:700">$${esc(o.total_amount)}</div>
          <div style="font-size:0.72rem;color:${statusColor};margin-top:0.2rem;text-transform:capitalize">${esc(String(o.status||'').replace(/_/g,' '))}</div>
        </div>
      </div>`;
    }).join('');
  } catch(e) {
    container.innerHTML = '<div style="background:var(--card-bg);border:1px solid var(--border);border-radius:14px;padding:2rem;text-align:center;color:var(--muted)">Could not load orders. Please try again.</div>';
  }
}

async function saveAccountSettings() {
  const nameVal = document.getElementById('acct-name').value.trim();
  if (nameVal.length < 2) { showToast('Please enter a valid name.', 'error'); return; }
  const user = AUTH.getCurrentUser();
  if (!user) return;
  const parts = nameVal.split(' ');
  const fname = parts[0], lname = parts.slice(1).join(' ') || parts[0];
  try {
    await SB.patch('najda_users', `id=eq.${user.id}`, { first_name: fname, last_name: lname, updated_at: new Date().toISOString() });
    user.firstName = fname; user.lastName = lname; user.name = nameVal;
    AUTH.setCurrentUser(user);
    updateNavAuth();
    showToast('Account settings saved!', 'success');
  } catch(e) {
    showToast('Could not save settings. Please try again.', 'error');
  }
}
