/** Hero rooftop fight (markup: HeroFight.astro, sprites: src/data/fight.ts).
 *  Two original pixel fighters, a coated hacker ("runner") and a suited agent, trade blows on the top
 *  edge of the left hero window, the agent gets kicked across the gap, the runner leaps after him, they
 *  clash on the right window, then both leap back to the left window: one 10 s loop, forever.
 *  - Geometry is read from the real windows (offsetLeft/Top, so the intro transforms don't matter) and
 *    re-read on resize: feet always land on the window top borders.
 *  - Phones (stacked windows): the same fight runs on the top window only, its two halves standing in
 *    for the two windows.
 *  - Only animates while the hero is on screen. Reduced motion: a static standoff across the gap.
 *  Decorative only: aria-hidden, pointer-events: none, nothing focusable. */
type F = 'idle' | 'run1' | 'run2' | 'punch' | 'kick' | 'block' | 'air' | 'land' | 'hit' | 'dodge';
interface Pose { x: number; y: number; f: F; left: boolean; air?: boolean }
interface Geo { L0: number; L1: number; yL: number; R0: number; R1: number; yR: number; sw: number; sh: number; h: number; stacked: boolean }
type Beat = [t: number, runner: F, agent: F, spark?: 'a' | 'r'];

export const FIGHT_LOOP = 10;
const LEFT1: Beat[] = [[0, 'idle', 'idle'], [0.3, 'punch', 'block', 'a'], [0.55, 'idle', 'idle'], [0.8, 'block', 'punch', 'r'], [1.05, 'idle', 'idle'], [1.3, 'kick', 'block', 'a'], [1.6, 'idle', 'idle'], [1.75, 'dodge', 'punch'], [2.0, 'punch', 'hit', 'a'], [2.15, 'idle', 'idle'], [2.3, 'kick', 'hit', 'a']];
const RIGHT: Beat[] = [[3.95, 'idle', 'idle'], [4.2, 'punch', 'block', 'a'], [4.45, 'idle', 'idle'], [4.7, 'block', 'kick', 'r'], [4.95, 'idle', 'idle'], [5.15, 'kick', 'block', 'a'], [5.4, 'idle', 'idle'], [5.55, 'dodge', 'punch'], [5.85, 'punch', 'hit', 'a'], [6.05, 'idle', 'idle']];
const LEFT2: Beat[] = [[7.7, 'idle', 'idle'], [8.1, 'punch', 'block', 'a'], [8.35, 'idle', 'idle'], [8.7, 'block', 'punch', 'r'], [8.95, 'idle', 'idle'], [9.3, 'kick', 'block', 'a'], [9.55, 'idle', 'idle']];
const BEATS = [...LEFT1, ...RIGHT, ...LEFT2];
// small lunge (+) or recoil (-) per pose, in sprite pixels, along the fighter's facing
const SHIFT: Partial<Record<F, number>> = { punch: 2, kick: 1, hit: -3, dodge: -2 };

const beatAt = (t: number) => { let b = BEATS[0]; for (const x of BEATS) if (x[0] <= t) b = x; return b; };
const ease = (u: number) => u * u * (3 - 2 * u);
const arc = (t: number, t0: number, t1: number, x0: number, y0: number, x1: number, y1: number, h: number) => {
  const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  return { x: x0 + (x1 - x0) * ease(u), y: y0 + (y1 - y0) * u - h * 4 * u * (1 - u) };
};
const runF = (t: number): F => (Math.floor(t / 0.09) % 2 ? 'run2' : 'run1');

/** Where both fighters are at loop time t (0..FIGHT_LOOP), plus an optional spark. Pure: tests use it too. */
export function fightPose(t: number, g: Geo) {
  const k = g.sw / 55, p = g.sw / 22; // scale vs desktop, one sprite pixel
  const reach = 110 * k, d = g.sw * 1.15;
  const cL = g.L1 - Math.min(reach, (g.L1 - g.L0) / 2), cR = g.R0 + Math.min(reach, (g.R1 - g.R0) / 2);
  const rA = cL - d / 2, aA = cL + d / 2, rB = cR - d / 2, aB = cR + d / 2;
  const edgeL = g.L1 - g.sw * 0.3, edgeR = g.R0 + g.sw * 0.3;
  const b = beatAt(t);
  let r: Pose, a: Pose;
  let fx = 0; // runner x for the beat-driven parts
  // runner
  if (t < 2.4) { fx = rA; r = { x: rA, y: g.yL, f: b[1], left: false }; }
  else if (t < 2.6) r = { x: rA, y: g.yL, f: 'idle', left: false };
  else if (t < 2.95) r = { x: rA + (edgeL - rA) * ((t - 2.6) / 0.35), y: g.yL, f: runF(t), left: false };
  else if (t < 3.75) r = { ...arc(t, 2.95, 3.75, edgeL, g.yL, rB, g.yR, g.h), f: 'air', left: false, air: true };
  else if (t < 3.95) r = { x: rB, y: g.yR, f: 'land', left: false };
  else if (t < 6.2) { fx = rB; r = { x: rB, y: g.yR, f: b[1], left: false }; }
  else if (t < 6.4) r = { x: rB, y: g.yR, f: 'land', left: false };
  else if (t < 7.2) r = { ...arc(t, 6.4, 7.2, rB, g.yR, rA, g.yL, g.h * 1.1), f: 'air', left: false, air: true };
  else if (t < 7.4) r = { x: rA, y: g.yL, f: 'land', left: false };
  else { fx = rA; r = { x: rA, y: g.yL, f: t < 7.7 ? 'idle' : b[1], left: false }; }
  // agent
  if (t < 2.3) a = { x: aA, y: g.yL, f: b[2], left: true };
  else if (t < 2.45) a = { x: aA, y: g.yL, f: 'hit', left: true };
  else if (t < 3.3) a = { ...arc(t, 2.45, 3.3, aA, g.yL, aB, g.yR, g.h * 0.75), f: 'hit', left: true, air: true };
  else if (t < 3.55) a = { x: aB, y: g.yR, f: 'land', left: true };
  else if (t < 3.95) a = { x: aB, y: g.yR, f: 'idle', left: true };
  else if (t < 6.2) a = { x: aB, y: g.yR, f: b[2], left: true };
  else if (t < 6.35) a = { x: aB, y: g.yR, f: 'idle', left: true };
  else if (t < 6.7) a = { x: aB + (edgeR - aB) * ((t - 6.35) / 0.35), y: g.yR, f: runF(t), left: true };
  else if (t < 7.5) a = { ...arc(t, 6.7, 7.5, edgeR, g.yR, aA, g.yL, g.h), f: 'air', left: true, air: true };
  else if (t < 7.7) a = { x: aA, y: g.yL, f: 'land', left: true };
  else a = { x: aA, y: g.yL, f: b[2], left: true };
  // lunges / recoils while trading blows
  if (fx) r.x += (SHIFT[r.f] ?? 0) * p;
  if (a.f !== 'air' && a.f !== 'land' && a.f !== 'run1' && a.f !== 'run2') a.x -= (SHIFT[a.f] ?? 0) * p;
  let spark: { x: number; y: number } | null = null;
  if (b[3] && t - b[0] < 0.16 && fx) {
    const y = r.y - g.sh * (r.f === 'kick' || a.f === 'kick' ? 0.52 : 0.68);
    spark = b[3] === 'a' ? { x: a.x - g.sw * 0.3, y } : { x: r.x + g.sw * 0.3, y };
  }
  return { r, a, spark };
}

export function initFight(reducedMQ: MediaQueryList) {
  const root = document.querySelector<HTMLElement>('.hfight');
  const grid = root?.parentElement;
  const hero = grid?.parentElement;
  const term = grid?.querySelector<HTMLElement>('.hero__term');
  const photo = grid?.querySelector<HTMLElement>('.portrait');
  if (!root || !grid || !hero || !term || !photo) return;
  const els = [...root.querySelectorAll<HTMLElement>('.hfight__f')];
  const sparks = [...root.querySelectorAll<HTMLElement>('.hfight__spark')];
  const frames = els.map((el) => new Map([...el.querySelectorAll<SVGGElement>('.ff')].map((g) => [g.dataset.frame as F, g])));
  let geo: Geo | null = null, raf = 0, visible = false, t0 = performance.now(), sparkI = 0, lastSparkAt = -1;

  const measure = () => {
    const sw = els[0].offsetWidth, sh = els[0].offsetHeight;
    if (!sw) return;
    const stacked = photo.offsetTop >= term.offsetTop + term.offsetHeight - 1;
    const T0 = term.offsetLeft, T1 = T0 + term.offsetWidth, yT = term.offsetTop;
    let g: Omit<Geo, 'h'>;
    if (stacked) {
      const mid = (T0 + T1) / 2;
      g = { L0: T0 + 6, L1: mid - 12, yL: yT, R0: mid + 12, R1: T1 - 6, yR: yT, sw, sh, stacked };
    } else {
      const P0 = photo.offsetLeft;
      g = { L0: T0, L1: T1, yL: yT, R0: P0, R1: P0 + photo.offsetWidth, yR: photo.offsetTop, sw, sh, stacked };
    }
    // room above the higher window top inside the hero (which clips): keep heads on screen at the apex
    const room = grid.offsetTop + Math.min(g.yL, g.yR) - sh - 8;
    geo = { ...g, h: Math.max(10, Math.min(sw * 1.6, room / 1.1)) }; // the leap back is 10% higher
    root.dataset.layout = stacked ? 'stacked' : 'split';
  };
  const put = (i: number, p: Pose) => {
    const el = els[i];
    el.style.transform = 'translate3d(' + (p.x - el.offsetWidth / 2).toFixed(1) + 'px,' + (p.y - el.offsetHeight).toFixed(1) + 'px,0)';
    el.classList.toggle('is-left', p.left);
    el.dataset.air = p.air ? '1' : '0';
    if (el.dataset.f !== p.f) {
      frames[i].get(el.dataset.f as F)?.classList.remove('on');
      frames[i].get(p.f)?.classList.add('on');
      el.dataset.f = p.f;
    }
  };
  const render = (t: number) => {
    if (!geo) return;
    const { r, a, spark } = fightPose(t, geo);
    put(0, r); put(1, a);
    root.dataset.t = t.toFixed(2);
    if (spark) {
      const b = beatAt(t)[0];
      if (b !== lastSparkAt) {
        lastSparkAt = b;
        const s = sparks[sparkI++ % sparks.length];
        s.style.translate = (spark.x - s.offsetWidth / 2).toFixed(1) + 'px ' + (spark.y - s.offsetHeight / 2).toFixed(1) + 'px'; // own property: the pop's scale must not scale it
        s.classList.remove('is-on'); void s.offsetWidth; s.classList.add('is-on');
      }
    }
  };
  const tick = (now: number) => {
    raf = 0;
    if (!visible || reducedMQ.matches) return;
    render(((now - t0) / 1000) % FIGHT_LOOP);
    raf = requestAnimationFrame(tick);
  };
  const still = () => {
    if (!geo) return;
    // static standoff: runner on the left window's inner edge, agent facing him across the gap
    put(0, { x: geo.L1 - geo.sw * 0.9, y: geo.yL, f: 'idle', left: false });
    put(1, { x: geo.R0 + geo.sw * 0.9, y: geo.yR, f: 'idle', left: true });
    root.dataset.t = 'still';
  };
  const apply = () => {
    measure();
    if (reducedMQ.matches) { if (raf) cancelAnimationFrame(raf); raf = 0; still(); }
    else if (visible && !raf) raf = requestAnimationFrame(tick);
    else if (!visible) render(((performance.now() - t0) / 1000) % FIGHT_LOOP);
    root.classList.add('is-ready');
  };
  const onResize = () => { measure(); if (reducedMQ.matches) still(); };
  new IntersectionObserver((en) => {
    visible = en[en.length - 1].isIntersecting;
    if (visible && !raf && !reducedMQ.matches) raf = requestAnimationFrame(tick);
  }).observe(hero);
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(grid);
  reducedMQ.addEventListener?.('change', apply);
  document.fonts?.ready.then(onResize);
  apply();
}
