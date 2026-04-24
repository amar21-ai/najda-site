/**
 * One-time extraction: decode every base64 `data:` URL inside index.html,
 * write real files into /assets/images/products/, and produce a cleaned
 * copy at scripts/_index.cleaned.html that references file paths instead.
 *
 * The cleaned copy becomes the source for the rest of the refactor
 * (CSS/JS/page splits). Original index.html is untouched by this script
 * so we can diff and re-run safely.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SRC  = path.join(ROOT, 'index.html');
const OUT  = path.join(ROOT, 'scripts', '_index.cleaned.html');
const IMG  = path.join(ROOT, 'assets', 'images', 'products');

// Semantic role → filename (order matches the 10 data URLs in index.html)
const ROLES = [
  'jacket-hero',        // pdp-media-0
  'jacket-labels',      // pdp-media-1
  'jacket-back',        // pdp-media-2
  'jacket-front',       // pdp-media-3
  'jacket-promo',       // pdp-media-4 (video)
  'jacket-hero',        // pdp-thumb-0 (dup of media-0)
  'jacket-labels',      // pdp-thumb-1 (dup of media-1)
  'jacket-back',        // pdp-thumb-2 (dup of media-2)
  'jacket-front',       // pdp-thumb-3 (dup of media-3)
  'jacket-hero',        // cardImage (dup of media-0)
];

function detectExt(buf, declared) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (declared === 'video/mp4') return 'mp4';
  if (buf.length >= 12 && buf.slice(4, 8).toString() === 'ftyp') return 'mp4';
  return 'bin';
}

const txt = fs.readFileSync(SRC, 'utf8');
const re = /data:(image\/[a-z]+|video\/mp4);base64,([^"]+)/g;

const writtenBySha = new Map();   // sha1 → relative path
let out = '';
let cursor = 0;
let idx = 0;
let m;

while ((m = re.exec(txt))) {
  const declared = m[1];
  const b64 = m[2];
  const role = ROLES[idx] || `asset-${idx}`;
  const buf = Buffer.from(b64, 'base64');
  const sha = crypto.createHash('sha1').update(buf).digest('hex');

  let rel;
  if (writtenBySha.has(sha)) {
    rel = writtenBySha.get(sha);
  } else {
    const ext = detectExt(buf, declared);
    const filename = `${role}.${ext}`;
    const full = path.join(IMG, filename);
    fs.writeFileSync(full, buf);
    rel = `/assets/images/products/${filename}`;
    writtenBySha.set(sha, rel);
    console.log(`wrote ${rel}  (${(buf.length/1024).toFixed(1)} KB, sha1=${sha.slice(0,8)})`);
  }

  // Append original up to the start of this data URL, then the replacement path
  out += txt.slice(cursor, m.index);
  out += rel;
  cursor = m.index + m[0].length;
  idx++;
}
out += txt.slice(cursor);

fs.writeFileSync(OUT, out);
console.log(`\n${idx} data URLs processed, ${writtenBySha.size} unique files written`);
console.log(`cleaned html: ${OUT}  (${(out.length/1024).toFixed(1)} KB, was ${(txt.length/1024/1024).toFixed(2)} MB)`);
