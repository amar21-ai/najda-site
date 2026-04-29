# NAJDA — Security setup

This file documents the security posture of the deployed site and the
manual steps that must be done in Supabase to make the policies match the
client-side assumptions. **Read this before launch.**

---

## 1. Supabase Row Level Security (RLS)

The browser ships with the Supabase **anon key** in `config/config.js`. Anyone
viewing the page source can extract it. That is intentional — anon keys are
designed to be public — but **every table the anon key can reach must have
RLS policies that block what the anon key should not be able to do**.

Open Supabase → Authentication → Policies (or use the SQL editor) and apply
the policies below.

### Step 1 — Add `is_admin` column to `najda_users`

```sql
alter table public.najda_users
  add column if not exists is_admin boolean not null default false;

-- Make yourself admin (replace with your email)
update public.najda_users
   set is_admin = true
 where lower(email) = lower('iamarelsegaey@gmail.com');
```

### Step 2 — Enable RLS on every table

```sql
alter table public.najda_users         enable row level security;
alter table public.orders              enable row level security;
alter table public.order_items         enable row level security;
alter table public.customer_addresses  enable row level security;
alter table public.contact_messages    enable row level security;
```

### Step 3 — Apply policies

The current site doesn't use Supabase Auth (it manages sessions client-side
with the anon key), so we cannot use `auth.uid()`. The best we can do until
the auth migration (recommendation #1 in the security review) is:

- **Block all anon SELECT** on tables that hold customer data
- **Allow anon INSERT** on tables that the public flow needs to write to
  (registration, order placement, contact submission)
- **Block anon UPDATE/DELETE** everywhere — there's no legitimate flow for
  unauthenticated users to mutate existing rows

```sql
-- najda_users — anon may INSERT (register) but not SELECT/UPDATE/DELETE.
-- Login intentionally cannot work via anon role; once you migrate to
-- Supabase Auth, login will use auth.users instead and this stays locked.
drop policy if exists "anon can register"        on public.najda_users;
drop policy if exists "anon can select self"     on public.najda_users;
create policy "anon can register" on public.najda_users
  for insert to anon with check (true);

-- INTERIM ONLY — the current login code reads password_hash from this
-- table, so we have to allow SELECT until the auth migration. After
-- migrating to Supabase Auth, drop this policy.
create policy "anon can select for interim login" on public.najda_users
  for select to anon using (true);

-- orders — anon may INSERT to place an order. Anon may NOT SELECT
-- (the admin page should be protected by other means until auth migration).
drop policy if exists "anon can place order"     on public.orders;
drop policy if exists "anon can read orders"     on public.orders;
create policy "anon can place order" on public.orders
  for insert to anon with check (true);
-- NOTE: with no SELECT policy and RLS on, anon cannot read orders.
-- This will break the admin page until you migrate to Supabase Auth and
-- add a "select to authenticated where is_admin = true" policy.

-- order_items
drop policy if exists "anon can place order_items" on public.order_items;
create policy "anon can place order_items" on public.order_items
  for insert to anon with check (true);

-- customer_addresses
drop policy if exists "anon can save address"   on public.customer_addresses;
create policy "anon can save address" on public.customer_addresses
  for insert to anon with check (true);

-- contact_messages
drop policy if exists "anon can submit contact" on public.contact_messages;
create policy "anon can submit contact" on public.contact_messages
  for insert to anon with check (true);
```

### Step 4 — Verify with a test from the browser console

Open https://najdasafety.com, F12 → Console, and run:

```js
fetch(`${NAJDA_CONFIG.SUPABASE_URL}/rest/v1/orders?select=*`, {
  headers: { apikey: NAJDA_CONFIG.SUPABASE_KEY, Authorization: 'Bearer '+NAJDA_CONFIG.SUPABASE_KEY }
}).then(r => r.json()).then(console.log);
```

You should get an empty array `[]` (RLS hides everything) or a permission
error — **not** a list of customer orders. If you get a list, RLS is
misconfigured and you should not launch.

---

## 2. Known unfixed issues (require larger work)

These are tracked in the security review and require architectural changes:

1. **Plaintext password storage** — passwords are stored unhashed in
   `najda_users.password_hash`. Must migrate to Supabase Auth
   (`supabase.auth.signUp` / `signInWithPassword`) which handles bcrypt
   hashing. ~3-4 hours of work; replaces all of `auth.js`.

2. **Real payment processing** — checkout currently saves an order to
   Supabase but does not charge the customer. Either wire up Stripe / Paymob
   or change the checkout copy to make it clear that payment is collected
   later ("Pre-order: no charge until ship date"). The current "No charge
   until shipment" line is correct but understated.

3. **No password reset flow** — once you migrate to Supabase Auth (#1),
   `supabase.auth.resetPasswordForEmail()` handles this for free.

4. **Sessions never expire** — `localStorage` 'najda_session' has no
   expiration. After auth migration, JWTs handle this automatically.

---

## 3. What we did fix in this round

| # | Issue | Mitigation |
|---|-------|------------|
| 1 | Stored XSS via order/contact data | Added `esc()` helper in misc.js; applied to every `innerHTML` interpolation of DB-sourced or form-input data (admin.js, account.js, checkout.js, cart.js, products.js, pdp.js) |
| 2 | Admin page accessible to anyone | Client gate in nav.js: `showPage('admin')` checks `AUTH.getCurrentUser().isAdmin`. Real defense is the RLS policy in step 3 above — without anon SELECT on `orders`, the admin page can't read data even if a non-admin bypasses the client gate |
| 3 | No CSP / security headers | `_headers` file at project root: CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, HSTS |
| 4 | Captcha disabled on contact form | Removed `_captcha: false` so formsubmit.co default challenge applies |
| 5 | Heavy PNG product images (~15 MB) | Converted to WebP at quality 82 (~500 KB total — 97% smaller) |

---

## 4. Recommended monitoring

- **Cloudflare Analytics** → watch for unusual traffic spikes on `/data/*`,
  `/rest/v1/*` — could indicate someone enumerating the API
- **Supabase Logs** → watch for RLS violations and 4xx responses
- **EmailJS dashboard** → monitor the daily-quota counter; sudden burn rate
  means someone's abusing the public key. Tighten allowed-origins to
  `https://najdasafety.com` only
