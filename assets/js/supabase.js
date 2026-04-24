// ================================================================
// SUPABASE wrapper — reads credentials from window.NAJDA_CONFIG
// ================================================================
const SUPABASE_URL = NAJDA_CONFIG.SUPABASE_URL;
const SUPABASE_KEY = NAJDA_CONFIG.SUPABASE_KEY;

const SB = {
  headers: {
    'apikey':        SUPABASE_KEY,
    'Authorization': 'Bearer ' + SUPABASE_KEY,
    'Content-Type':  'application/json',
    'Prefer':        'return=representation',
  },
  async get(table, query) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, { headers: this.headers });
    return res.json();
  },
  async post(table, body) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST', headers: this.headers, body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(data));
    return data;
  },
  async patch(table, query, body) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
      method: 'PATCH', headers: this.headers, body: JSON.stringify(body),
    });
    return res.json();
  },
};
