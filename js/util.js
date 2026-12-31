// Small helpers shared by the 3D pages and the paper-cut page
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

// Calls step(seconds since last frame) while the element is on screen
export function whileVisible(el, step) {
  let on = false, last = 0;
  const tick = (t) => {
    if (!on) return;
    step(Math.min(0.05, (t - last) / 1000)); last = t;
    requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    const was = on; on = e.isIntersecting;
    if (on && !was) requestAnimationFrame((t) => { last = t; tick(t); });
  }).observe(el);
}
