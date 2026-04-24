/**
 * NAJDA — site-wide configuration (single source of truth).
 * Loaded before any other /assets/js/*.js file.
 *
 * NOTE: the Supabase key is the public "anon" key with RLS enforced —
 * safe to ship. The EmailJS public key is also designed to be exposed.
 * Do NOT place Supabase service-role keys or private EmailJS keys here.
 */
window.NAJDA_CONFIG = {
  SUPABASE_URL: "https://angwwrzcytelwlfuoyno.supabase.co",
  SUPABASE_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFuZ3d3cnpjeXRlbHdsZnVveW5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzODg0MDgsImV4cCI6MjA5MDk2NDQwOH0.bKK7qsoxFMdivM_5t4XZ08HVgeDYLdxUVNki4J650UA",

  EMAILJS: {
    SERVICE_ID:  "service_mkelhob",
    TEMPLATE_ID: "template_yeud0pg",
    PUBLIC_KEY:  "l0nng4CMlkcCB90xi"
  },

  FX: {
    EGP: { symbol: "EGP", sign: "ج.م ", rate: 1,    cod: 250, codLabel: "EGP 250", name: "Egypt"  },
    USD: { symbol: "USD", sign: "$",    rate: 0.02, cod: 5,   codLabel: "$5",      name: "Global" }
  },

  BASE_PRICE_EGP: 9999,

  DATA_URLS: {
    products:  "/data/products.json",
    contact:   "/data/contact.json",
    company:   "/data/company.json",
    faqs:      "/data/faqs.json"
  },

  PAGE_URLS: {
    home:           "/pages/home.html",
    products:       "/pages/products.html",
    detail:         "/pages/product-detail.html",
    auth:           "/pages/auth.html",
    checkout:       "/pages/checkout.html",
    "order-success":"/pages/order-success.html",
    account:        "/pages/account.html",
    about:          "/pages/about.html",
    contact:        "/pages/contact.html",
    admin:          "/pages/admin.html"
  }
};
