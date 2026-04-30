// ================================================================
// FRAGMENT LOADER — injects /components and /pages HTML into the DOM
// ================================================================
async function _fetchText(url) {
  // Append a version stamp so browsers can't return a stale cached fragment
  const sep = url.includes('?') ? '&' : '?';
  const versioned = `${url}${sep}v=20260430g`;
  const res = await fetch(versioned);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  return res.text();
}

async function injectHTML(selector, url) {
  const host = document.querySelector(selector);
  if (!host) throw new Error('No host for ' + selector);
  host.insertAdjacentHTML('beforeend', await _fetchText(url));
}

async function loadAllPages(selector) {
  const host = document.querySelector(selector);
  if (!host) throw new Error('No host for ' + selector);
  const urls = Object.values(NAJDA_CONFIG.PAGE_URLS);
  const htmls = await Promise.all(urls.map(_fetchText));
  host.insertAdjacentHTML('beforeend', htmls.join('\n'));
}
