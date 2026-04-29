// ================================================================
// SCROLL REVEAL + STATS COUNTER
// Restraint per motion.md: opacity 0→1 + translateY 16→0 over base
// duration with ease-out. Stats counters animate from 0 → final on
// view. Single axis, single property. No bounce.
// ================================================================
function initReveal() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-revealed'));
    document.querySelectorAll('[data-count]').forEach(el => { el.textContent = el.dataset.count; });
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-revealed');
      if (e.target.dataset && e.target.dataset.count !== undefined) _animateCount(e.target);
      io.unobserve(e.target);
    }
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  document.querySelectorAll('[data-count]').forEach(el => io.observe(el));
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
