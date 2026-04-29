// ================================================================
// FORM HELPERS + MISC
// ================================================================
function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function isPhone(v) { return v.replace(/[\s\-\+\(\)]/g,'').length>=7; }

// HTML-escape helper — use for any string that's interpolated into innerHTML
// where the source could be attacker-influenced (DB rows, form input, URL).
// Returns '' for null/undefined so templates don't print "undefined".
function esc(v) {
  if (v == null) return '';
  return String(v).replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[c]));
}
function validateField(id, errId, check) {
  const el=document.getElementById(id); const err=document.getElementById(errId);
  if (!el||!err) return true;
  const valid=check(el.value);
  el.classList.toggle('error',!valid);
  err.classList.toggle('show',!valid);
  return valid;
}

function toggleFaq(el) { el.closest('.faq-item').classList.toggle('open'); }

function showToast(msg, type) {
  const t=document.getElementById('toast');
  if (!t) return;
  t.textContent=msg;
  t.className='toast '+(type==='success'?'success':type==='error'?'error-t':'');
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),3500);
}

function subscribeNewsletter() {
  const e=document.getElementById('newsletter-email');
  if (!isEmail(e.value)) { showToast('Please enter a valid email address.','error'); return; }
  showToast("You're on the list! We'll notify you at launch.",'success');
  e.value='';
}
