// ================================================================
// SCROLL REVEAL + STATS COUNTER
// Restraint per motion.md: opacity 0→1 + translateY 16→0 over base
// duration with ease-out. Stats counters animate from 0 → final on
// view. Single axis, single property. No bounce.
// ================================================================
let _revealIO = null;
let _revealReducedMotion = false;

function initReveal() {
  _revealReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (_revealReducedMotion) {
    rescanReveal();
    return;
  }
  _revealIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-revealed');
      if (e.target.dataset && e.target.dataset.count !== undefined) _animateCount(e.target);
      _revealIO.unobserve(e.target);
    }
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  rescanReveal();
}

// Called by nav.js whenever a new page becomes active so newly-visible
// .reveal elements get observed (the original IO observed only what was
// in the DOM at boot — but inactive pages are display:none, so their
// children weren't picked up).
function rescanReveal() {
  const all = document.querySelectorAll('.reveal:not(.is-revealed), [data-count]:not(.is-revealed)');
  if (_revealReducedMotion || !_revealIO) {
    all.forEach(el => {
      el.classList.add('is-revealed');
      if (el.dataset && el.dataset.count !== undefined) el.textContent = el.dataset.count;
    });
    return;
  }
  all.forEach(el => _revealIO.observe(el));
}

function _animateCount(el) {
  const target = el.dataset.count;
  const isDecimal = target.includes('.');
  const isPercent = (el.dataset.suffix || '').includes('%');
  const finalNum = parseFloat(target);
  if (isNaN(finalNum)) { el.textContent = target; return; }

  const duration = 1100;
  const startTs = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  function step(now) {
    const t = Math.min(1, (now - startTs) / duration);
    const eased = ease(t);
    const v = finalNum * eased;
    el.textContent = isDecimal ? v.toFixed(1) : Math.floor(v).toString();
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = target;
  }
  requestAnimationFrame(step);
}
