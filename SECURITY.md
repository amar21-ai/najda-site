# NAJDA — Security setup

This file documents the security posture of the deployed site and the
manual steps that must be done in Supabase to make the database policies
match the client-side assumptions. **Read this before launch.**

---

## 1. Migrate to Supabase Auth (one-time, run after the migration commit)

The site previously stored plaintext passwords in `najda_users.password_hash`.
That column and all the rows in it are now obsolete — passwords have
moved to Supabase's built-in `auth.users` table where they're bcrypt-hashed
on the server. `najda_users` becomes a pure profile table keyed on
`id = auth.users.id`.

### Step A — Open the SQL Editor

`https://supabase.com/dashboard` → your project → SQL Editor → **+ New query**.

### Step B — Wipe the old test users and the old `password_hash` column

```sql
-- Old test accounts had plaintext passwords. They cannot be migrated to
-- auth.users (bcrypt is one-way) — users will need to re-register.
-- If you have ANY test data linked to these users that you want to keep,
-- export it first.
delete from public.najda_users;

-- Drop the unused column.
alter table public.najda_users drop column if exists password_hash;

-- Make the najda_users.id column reference auth.users.id, so RLS can use
-- auth.uid() to identify the row owner.
alter table public.najda_users
  alter column id type uuid using id::uuid;
alter table public.najda_users
  add constraint najda_users_auth_fk
  foreign key (id) references auth.users(id) on delete cascade;

-- is_admin column should already exist from the previous round. Add if not.
alter table public.najda_users
  add column if not exists is_admin boolean not null default false;
```

> If `najda_users.id` was previously `text` or `bigint`, the `alter
> column ... type uuid using id::uuid` may fail. In that case, drop
> the table and recreate:
> ```sql
> drop table public.najda_users cascade;
> create table public.najda_users (
>   id          uuid primary key references auth.users(id) on delete cascade,
>   email       text not null,
>   first_name  text,
>   last_name   text,
>   is_admin    boolean not null default false,
>   created_at  timestamptz not null default now(),
>   updated_at  timestamptz
> );
> ```

### Step C — Apply the new RLS policies

```sql
-- najda_users — drop the old "anon can select for interim login" policy.
-- That policy let the old plaintext-login code read every row; now that
-- Auth handles login, no anon SELECT is needed.
drop policy if exists "anon can register"                on public.najda_users;
drop policy if exists "anon can select for interim login" on public.najda_users;
drop policy if exists "users can select their own profile" on public.najda_users;
drop policy if exists "users can insert their own profile" on public.najda_users;
drop policy if exists "users can update their own profile" on public.najda_users;

alter table public.najda_users enable row level security;

-- Each authenticated user can read, insert, and update their own row.
create policy "users can select their own profile" on public.najda_users
  for select to authenticated using (auth.uid() = id);
create policy "users can insert their own profile" on public.najda_users
  for insert to authenticated with check (auth.uid() = id);
create policy "users can update their own profile" on public.najda_users
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- orders — anonymous (guest) checkout still allowed via INSERT.
-- Authenticated users can SELECT their own orders.
drop policy if exists "anon can place order"     on public.orders;
drop policy if exists "users can read their orders" on public.orders;
drop policy if exists "admins can read all orders"  on public.orders;

alter table public.orders enable row level security;
alter table public.orders force  row level security;

create policy "anon can place order" on public.orders
  for insert to anon with check (true);
create policy "auth can place order" on public.orders
  for insert to authenticated with check (true);
create policy "users can read their orders" on public.orders
  for select to authenticated using (user_id = auth.uid());
create policy "admins can read all orders" on public.orders
  for select to authenticated using (
    exists (
      select 1 from public.najda_users
       where id = auth.uid() and is_admin = true
    )
  );

-- order_items — readable when the parent order is readable (Postgres
-- joins through RLS automatically), but explicit policy for safety.
drop policy if exists "anon can place order_items"   on public.order_items;
drop policy if exists "auth can place order_items"   on public.order_items;
drop policy if exists "users can read their items"   on public.order_items;
drop policy if exists "admins can read all items"    on public.order_items;

alter table public.order_items enable row level security;
alter table public.order_items force  row level security;

create policy "anon can place order_items" on public.order_items
  for insert to anon with check (true);
create policy "auth can place order_items" on public.order_items
  for insert to authenticated with check (true);
create policy "users can read their items" on public.order_items
  for select to authenticated using (
    exists (
      select 1 from public.orders o
       where o.id = order_id and o.user_id = auth.uid()
    )
  );
create policy "admins can read all items" on public.order_items
  for select to authenticated using (
    exists (
      select 1 from public.najda_users
       where id = auth.uid() and is_admin = true
    )
  );

-- customer_addresses — same pattern as orders
drop policy if exists "anon can save address"        on public.customer_addresses;
drop policy if exists "auth can save address"        on public.customer_addresses;
drop policy if exists "users can read their addresses" on public.customer_addresses;

alter table public.customer_addresses enable row level security;
alter table public.customer_addresses force  row level security;

create policy "anon can save address" on public.customer_addresses
  for insert to anon with check (true);
create policy "auth can save address" on public.customer_addresses
  for insert to authenticated with check (true);
create policy "users can read their addresses" on public.customer_addresses
  for select to authenticated using (user_id = auth.uid());

-- contact_messages — anyone can submit; only admins can read
drop policy if exists "anon can submit contact"  on public.contact_messages;
drop policy if exists "auth can submit contact"  on public.contact_messages;
drop policy if exists "admins can read contact"  on public.contact_messages;

alter table public.contact_messages enable row level security;
alter table public.contact_messages force  row level security;

create policy "anon can submit contact" on public.contact_messages
  for insert to anon with check (true);
create policy "auth can submit contact" on public.contact_messages
  for insert to authenticated with check (true);
create policy "admins can read contact" on public.contact_messages
  for select to authenticated using (
    exists (
      select 1 from public.najda_users
       where id = auth.uid() and is_admin = true
    )
  );
```

### Step D — Re-create your admin account

Old test accounts were just deleted. Sign up again on the live site
with your real email (you'll receive a confirmation email — click the
link to activate). Then promote yourself to admin:

```sql
update public.najda_users
   set is_admin = true
 where lower(email) = lower('iamarelsegaey@gmail.com');
```

(Replace with whichever email you signed up with.)

### Step E — Configure Supabase Auth

In the Supabase dashboard:

1. **Authentication → Sign In / Up → Email** — make sure "Enable Email
   provider" is on. **Toggle on "Confirm email"** if you want users to
   verify before signing in (recommended for production).
2. **Authentication → URL Configuration**:
   - Site URL: `https://najdasafety.com`
   - Redirect URLs: add `https://najdasafety.com/?type=recovery`,
     `https://najdasafety.com/`, and `http://localhost:8000/?type=recovery`,
     `http://localhost:8000/` (the last two for local development)
3. **Authentication → Email Templates → Confirm signup / Reset password**:
   make sure the email template links use `{{ .SiteURL }}` (Supabase
   substitutes it automatically). The default templates are fine.
4. (Optional, but recommended) **Authentication → Email Templates →
   SMTP Settings**: configure custom SMTP so emails come from
   `noreply@najdasafety.com` instead of `*@supabase.io`. Set up later
   via your domain's email service (or just use Supabase's default
   for now — Gmail will deliver them).

---

## 2. Verify everything works

### Functional smoke test

1. **Sign up** with a new email. You should get a confirmation email
   from Supabase. Click the link.
2. **Sign in** — you should land on home with your name in the nav.
3. **Place an order** as that signed-in user.
4. **Open Account → Orders** — your order should appear.
5. **Sign out**, then **sign in as a different user**. Open Account
   → Orders. You should NOT see the first user's order.

### Security smoke test (RLS)

In DevTools console on `https://najdasafety.com` (signed out):

```js
fetch(`${NAJDA_CONFIG.SUPABASE_URL}/rest/v1/orders?select=*`, {
  headers: { apikey: NAJDA_CONFIG.SUPABASE_KEY, Authorization: 'Bearer '+NAJDA_CONFIG.SUPABASE_KEY }
}).then(r => r.json()).then(console.log);
```

Expected: empty array `[]`. RLS blocks anon SELECT on orders.

Same query while signed in as a regular (non-admin) user should return
only that user's orders. Same query while signed in as an admin should
return all orders.

### Admin page

1. Sign in as your admin account (after running step D above).
2. Open the admin page — `showPage('admin')` from the console, or click
   any admin link if exposed.
3. The orders dashboard should load and display all orders.

If the admin page shows "Failed to load orders", the `is_admin = true`
flag isn't set in `najda_users` for your row, OR the RLS admin-read
policy didn't get created. Re-check both.

---

## 3. What we did fix in this round

| # | Issue | Mitigation |
|---|-------|------------|
| 1 | Plaintext passwords | Migrated to Supabase Auth — bcrypt hashing, JWT sessions, auto-refresh, email confirmation, password reset all built in |
| 2 | Email enumeration on signup | Supabase's signUp returns the same response whether the email is taken or not |
| 3 | No password reset flow | `supabase.auth.resetPasswordForEmail()` + reset UI in `pages/auth.html` |
| 4 | Sessions never expired | JWT access tokens auto-expire (1h) and refresh in the background |
| 5 | Stored XSS via order/contact data | `esc()` helper applied to 53 interpolation sites |
| 6 | Admin page accessible to anyone | Client-side gate + RLS policy that only admins (per najda_users.is_admin) can SELECT orders |
| 7 | No CSP / security headers | `_headers` file with CSP, X-Frame-Options DENY, HSTS, Referrer-Policy, Permissions-Policy |
| 8 | Captcha disabled on contact form | Restored formsubmit.co default challenge |
| 9 | Heavy PNG images (~15 MB) | Converted to WebP (~500 KB total — 97% smaller) |

---

## 4. Still open (recommend before public launch)

1. **Real payment processing** — checkout currently saves an order to
   Supabase but does not charge the customer. Either wire up Stripe /
   Paymob / Fawry, or change the checkout copy to make it crystal clear
   that payment is collected later ("Pre-order: no charge until ship
   date — we'll email you to collect payment when we're ready to ship").

2. **Custom SMTP for Auth emails** — currently emails come from
   `*@supabase.io`. Some users' spam filters bounce them. Set up custom
   SMTP via Supabase → Authentication → Email Templates → SMTP Settings.

3. **Dependency Subresource Integrity (SRI)** — three CDN scripts
   (`emailjs`, `supabase`, `three`) load without `integrity="sha384-..."`.
   If a CDN is ever compromised the site loads attacker JS. Add SRI
   hashes when you have a stable version pin policy.

4. **Cloudflare Turnstile** as a stronger captcha than formsubmit.co's
   built-in. Free, you're already on Cloudflare. Drop into the contact
   form when you have time.

---

## 5. Recommended monitoring

- **Cloudflare Analytics** — watch for unusual spikes on `/data/*`,
  `/rest/v1/*` paths
- **Supabase Logs** — watch for RLS-violation rejections and 4xx error
  bursts
- **EmailJS dashboard** — monitor the daily quota. Sudden burn rate
  means someone's hammering the public key. Tighten allowed-origins
  to `https://najdasafety.com` only
- **Supabase Auth → Users tab** — watch for registration spikes
  (potential bot signup abuse). Supabase has built-in rate limits but
  you can enforce stricter ones in **Auth → Rate Limits**
