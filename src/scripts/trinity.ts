/** Trinity on her motorcycle (markup: Trinity.astro, sprites: src/data/trinity.ts).
 *  - Rides left -> right along the rule of the "[2] ~/ABOUT" header, end to end: she enters at the left
 *    end of the rule and leaves at the right end (the lane is clipped to the rule, so she never touches
 *    the title or the Japanese label), then returns after a short pause, forever. Like the white rabbit:
 *    a crossing takes 9-12 s, the pause is 1.5-4.5 s, and the first appearance is already part-way across.
 *  - Wheels turn, the body rides up and down on the suspension and the exhaust puffs (frames ride1..4).
 *  - Only animates while the lane is on screen (IntersectionObserver); rAF also stops in background tabs.
 *    Under prefers-reduced-motion she is parked on the rule in a static pose.
 * Decorative only: the lane is aria-hidden, pointer-events: none and nothing in it can take focus. */
type Frame = 'park' | 'ride1' | 'ride2' | 'ride3' | 'ride4';
type Mode = 'run' | 'away' | 'still';
const RIDE: Frame[] = ['ride1', 'ride2', 'ride3', 'ride4'];

export function initTrinity(reducedMQ: MediaQueryList) {
  const lane = document.querySelector<HTMLElement>('.trin__lane');
  const el = lane?.querySelector<HTMLElement>('.trin');
  if (!lane || !el) return;
  const R = Math.random;
  let w = 0, rw = 68, x = 0, speed = 0, mode: Mode = 'away', until = 0, fi = 0, frameAt = 0;
  let visible = false, raf = 0, last = 0;

  const measure = () => { w = lane.clientWidth; rw = el.offsetWidth || 68; };
  const setF = (f: Frame) => { if (el.dataset.f !== f) el.dataset.f = f; };
  const setMode = (m: Mode) => { mode = m; el.dataset.mode = m; };
  const place = () => { el.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`; };

  const startRun = (now: number) => {
    measure();
    x = -rw - 4;
    speed = (w + rw * 2 + 8) / (9 + R() * 3);
    fi = 0; frameAt = now;
    setMode('run'); setF(RIDE[0]); place();
  };
  const tick = (now: number) => {
    raf = 0;
    if (!visible || mode === 'still') return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (mode === 'run') {
      if (now - frameAt >= 70) { frameAt = now; fi = (fi + 1) % RIDE.length; setF(RIDE[fi]); }
      x += speed * dt;
      place();
      if (x > w + 4) { setMode('away'); setF('park'); until = now + 1500 + R() * 3000; }
    } else if (now > until) startRun(now);
    raf = requestAnimationFrame(tick);
  };
  const resume = () => { if (!raf && visible && mode !== 'still') { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

  const applyMotion = () => {
    measure();
    if (reducedMQ.matches) {
      stop(); setMode('still'); setF('park');
      x = Math.max(0, Math.min(w * 0.3, w - rw)); place();
    } else {
      startRun(performance.now());
      x = w * (0.05 + R() * 0.35); place(); // already on her way when the header scrolls into view
      resume();
    }
  };

  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) resume(); else stop();
  }, { rootMargin: '40px 0px' }).observe(lane);
  if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); if (mode === 'still') { x = Math.max(0, Math.min(w * 0.3, w - rw)); place(); } }).observe(lane);
  reducedMQ.addEventListener?.('change', applyMotion);
  applyMotion();
}
