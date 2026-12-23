// Phones: no zooming in by a quick second tap, nor by two thumbs on the pedals. iPhones do both in spite of touch-action.
const NATIVE = 'input, textarea, select, label, a, summary, :disabled'; // these need the browser's own tap
let from = null, // where the finger came down
  last = -1000;
const zoomed = () => (window.visualViewport?.scale || 1) > 1.01; // then the way back out stays open
addEventListener('touchstart', e => (from = e.touches.length === 1 ? e.touches[0] : null), { capture: true, passive: true });
addEventListener(
  'touchend',
  e => {
    const t = e.changedTouches[0],
      quick = e.timeStamp - last < 400;
    last = e.timeStamp;
    if (!quick || !e.cancelable || zoomed() || !(e.target instanceof Element) || e.target.closest(NATIVE)) return;
    if (document.body.classList.contains('bare')) return; // a double tap leaves the full view
    e.preventDefault();
    // that took the tap's click with it: give it back, unless the finger had moved or others are down
    if (!from || t.identifier !== from.identifier || Math.hypot(t.clientX - from.clientX, t.clientY - from.clientY) > 10) return;
    e.target.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        detail: 1,
        clientX: t.clientX,
        clientY: t.clientY,
      }),
    );
  },
  { capture: true, passive: false },
);
addEventListener('gesturestart', e => zoomed() || e.preventDefault(), { passive: false });

// The screen stays on while driving: cruising needs no touch for minutes
let lock = null;
const stay = async () => {
  const want = document.body.classList.contains('driving') && !document.hidden;
  if (!want || (lock && !lock.released)) return;
  try {
    lock = await navigator.wakeLock?.request('screen');
  } catch {} // not allowed here, or the battery is low
};
new MutationObserver(stay).observe(document.body, { attributes: true, attributeFilter: ['class'] });
document.addEventListener('visibilitychange', stay);

// As a website of its own (never inside another page): keep a copy to play without a connection, see sw.js
if (!window.claude && window === window.top && location.protocol === 'https:' && 'serviceWorker' in navigator) {
  const whole = () => document.body.classList.contains('ready');
  const keep = async () => {
    try {
      await navigator.serviceWorker.register('sw.js');
      const { active } = await navigator.serviceWorker.ready;
      const used = performance.getEntriesByType('resource').map(e => e.name);
      active?.postMessage([...new Set([location.href.split(/[?#]/)[0], ...used])].filter(u => u.startsWith('https:')));
    } catch {} // private browsing
  };
  const t = setInterval(() => whole() && (clearInterval(t), setTimeout(keep, 4000)), 1000); // after the start, not during it
}
