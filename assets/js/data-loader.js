// ================================================================
// DATA LOADER — fetches /data/*.json into globals
// Populates: PRODUCTS, CONTACT, COMPANY, FAQS
// ================================================================
let PRODUCTS = [];
let CONTACT  = null;
let COMPANY  = null;
let FAQS     = null;

async function loadData() {
  const urls = NAJDA_CONFIG.DATA_URLS;
  const [p, c, co, f] = await Promise.all([
    fetch(urls.products).then(r => r.json()),
    fetch(urls.contact ).then(r => r.json()),
    fetch(urls.company ).then(r => r.json()),
    fetch(urls.faqs    ).then(r => r.json()),
  ]);
  PRODUCTS = p;
  CONTACT  = c;
  COMPANY  = co;
  FAQS     = f;
}

function getProduct(id) { return PRODUCTS.find(p => p.id === id); }
