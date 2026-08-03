# NAJDA — Maritime Safety Website

Marketing and pre-order website for **NAJDA**, a maritime-safety startup building
intelligent wearables that broadcast a wearer's location and vital signs, and
fire a one-touch SOS over the Iridium satellite network — anywhere on Earth.

The site introduces the flagship **Smart Bracelet** (and the in-development
**Smart Life Jacket**), and converts visitors into $150 pre-orders ahead of the
July 2026 launch. Engineered in Cairo, tested in the Red Sea.

> *Every second matters. NAJDA turns data into rescue.*

---

## Highlights

- **Zero-framework SPA** — hand-built with vanilla HTML, CSS, and JavaScript.
  A single `index.html` shell hydrates page fragments from `/pages/*` via a
  small client-side hash router. No React, no bundler, no build step beyond
  config generation.
- **Interactive 3D hero** — a Three.js viewer renders the bracelet in-browser,
  with WebGL auto-rotate disabled under `prefers-reduced-motion`.
- **Real e-commerce flow** — product catalog, product detail, cart, checkout,
  order confirmation, and a customer account area, all backed by Supabase.
- **Multi-currency** — EGP / USD switching with per-region cash-on-delivery
  pricing, driven from a single config object.
- **Security-first** — strict Content-Security-Policy, HSTS, `X-Frame-Options`,
  Subresource Integrity on third-party scripts, a published security policy
  (`SECURITY.md` + `/.well-known/security.txt`), and a secrets-out-of-git build
  step.
- **Accessible by design** — targets WCAG 2.1 AA: keyboard-navigable, visible
  focus rings, labelled form fields, and full reduced-motion support.
- **Edge-deployed** — ships on Cloudflare Pages with long-immutable caching for
  hashed assets and short revalidation for content fragments.

---

## Tech stack

| Layer            | Technology |
| ---------------- | ---------- |
| Frontend         | Vanilla HTML / CSS / JavaScript (no framework) |
| 3D               | [Three.js](https://threejs.org/) (via import map) |
| Auth & data      | [Supabase](https://supabase.com/) (Postgres, Auth, Row-Level Security) |
| Transactional email | [EmailJS](https://www.emailjs.com/) (order confirmations) |
| Contact form     | [FormSubmit](https://formsubmit.co/) |
| Hosting / CDN    | [Cloudflare Pages](https://pages.cloudflare.com/) |
| Build            | Node script (`scripts/build-config.js`) — no bundler |

---

## Project structure

```
├── index.html              # SPA shell + Three.js import map
├── pages/                  # Page fragments loaded by the router
│   ├── home.html
│   ├── products.html
│   ├── product-detail.html
│   ├── checkout.html
│   ├── order-success.html
│   ├── account.html  auth.html  about.html  contact.html  admin.html
├── components/             # Shared fragments (nav, toast)
├── data/                   # Content as JSON (products, company, contact, faqs)
├── assets/                 # css/ js/ fonts/ images/ models/
├── scripts/                # Build & maintenance tooling
│   ├── build-config.js     # Generates config/config.js from env vars
│   ├── regen-sri.py        # Recomputes Subresource Integrity hashes
│   └── split-css.js  split-html.js  extract-media.js  export-favicons.py
├── _headers                # Cloudflare security + caching headers
├── wrangler.json           # Cloudflare Pages config
├── SECURITY.md             # Vulnerability disclosure policy
└── .well-known/security.txt
```

Content is data-driven: catalog copy, company info, contact details, and FAQs
all live in `data/*.json`, so the site can be updated without touching markup.

---

## Configuration & secrets

Runtime settings (Supabase, EmailJS, contact email) are **never committed**.
`scripts/build-config.js` reads them from environment variables and generates
`config/config.js` at build time — locally from `.env`, and in CI from the
Cloudflare project's build variables. The generated file is gitignored.

Only the Supabase **anon** key is exposed to the browser, which is by design:
it carries no privileges beyond what Row-Level Security policies permit.

Copy the template and fill in your own values:

```bash
cp .env.example .env
# edit .env — SUPABASE_URL, SUPABASE_ANON_KEY, EMAILJS_*, CONTACT_EMAIL
```

## Run locally

No dependencies to install — it's a static site. Generate the config, then serve
the folder with any static server:

```bash
node scripts/build-config.js      # writes config/config.js from .env
npx serve .                       # or: python -m http.server
```

Then open the printed local URL.

## Deploy

Deployment is handled by Cloudflare Pages. On every push, Cloudflare runs the
build command from `wrangler.json` (`node scripts/build-config.js`) using the
environment variables configured under **Settings → Variables and Secrets**, then
serves the repository root as static assets.

---

## Security

NAJDA takes security seriously for a product whose entire promise is safety.
Third-party scripts are pinned with Subresource Integrity, a strict CSP limits
what the site can load and connect to, and a coordinated-disclosure policy is
published in [`SECURITY.md`](SECURITY.md) and
[`/.well-known/security.txt`](.well-known/security.txt).

---

## License

© 2026 NAJDA. All rights reserved. This repository is published for portfolio and
reference purposes; the NAJDA name, branding, and product designs are property of
their owner.
