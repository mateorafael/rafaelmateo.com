/**
 * The Matrix spoon (Contact section). Drawn as an outline computed from a spine: a handle that
 * widens into a bowl. Holding it (mouse, touch, or Space/Enter) bends the spine at the neck and
 * curls the bowl over with a little liquid ripple, like in the film; letting go springs it back
 * with a small overshoot. `spoonPaths` is pure (the server uses it for the resting shape too).
 */

const N = 56; // samples along the spine
const LEN = 310; // spine length in viewBox units
const X0 = 16;
const Y0 = 168;
const TILT = -0.2; // resting angle (rad): the spoon rises slightly to the right

const gauss = (s: number, c: number, w: number) => Math.exp(-(((s - c) / w) ** 2));
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Half-width of the spoon at spine position s (0 = handle tip, 1 = bowl tip). */
function halfWidth(s: number): number {
  const tip = s < 0.03 ? Math.sqrt(Math.max(0, 1 - ((0.03 - s) / 0.03) ** 2)) : 1;
  const handle = (2.6 + 2.4 * smooth(0, 0.64, s)) * tip * (1 - smooth(0.7, 0.8, s));
  const u = (s - 0.83) / 0.17;
  const bowl = Math.abs(u) < 1 ? 24 * Math.sqrt(1 - u * u) : 0;
  return Math.max(handle, bowl);
}

/** Bend of the spine: how fast the angle changes at s, for a bend amount b (0..1, may overshoot). */
function curvature(s: number, b: number, ripple: number, t: number): number {
  const neck = 2.5 * gauss(s, 0.66, 0.1);
  const arm = -0.9 * gauss(s, 0.36, 0.16);
  const sway = 0.35 * gauss(s, 0.2, 0.3);
  return b * (neck + arm + sway) * 3.1 + ripple * Math.sin(s * 13 - t * 11) * 1.2;
}

type Pt = [number, number];

function spine(b: number, ripple: number, t: number): { p: Pt[]; a: number[] } {
  const p: Pt[] = [];
  const a: number[] = [];
  let x = X0;
  let y = Y0;
  let th = TILT;
  const ds = 1 / (N - 1);
  for (let i = 0; i < N; i++) {
    const s = i * ds;
    p.push([x, y]);
    a.push(th);
    th += curvature(s, b, ripple, t) * ds;
    x += Math.cos(th) * LEN * ds;
    y += Math.sin(th) * LEN * ds;
  }
  return { p, a };
}

const f = (n: number) => n.toFixed(1);

/**
 * SVG path data for the spoon body, its highlight and the glitch ghosts.
 * `bend` is 0 (resting) to 1 (fully bent); `ripple` 0..1 is the liquid shimmer; `t` is seconds.
 */
export function spoonPaths(bend: number, ripple = 0, t = 0): { body: string; shine: string; ghost: number } {
  const { p, a } = spine(bend, ripple, t);
  const left: Pt[] = [];
  const right: Pt[] = [];
  const shine: Pt[] = [];
  p.forEach(([x, y], i) => {
    const s = i / (N - 1);
    const w = halfWidth(s);
    const nx = -Math.sin(a[i]);
    const ny = Math.cos(a[i]);
    left.push([x + nx * w, y + ny * w]);
    right.push([x - nx * w, y - ny * w]);
    if (s > 0.04 && s < 0.94) shine.push([x - nx * w * 0.45, y - ny * w * 0.45]);
  });
  const ring = [...left, ...right.reverse()];
  const body = 'M' + ring.map(([x, y]) => f(x) + ' ' + f(y)).join('L') + 'Z';
  const hi = 'M' + shine.map(([x, y]) => f(x) + ' ' + f(y)).join('L');
  return { body, shine: hi, ghost: Math.min(1, Math.abs(bend)) };
}

/** Wire up every `.spoon` on the page. `reduced()` is the reduced-motion check. */
export function initSpoon(reduced: () => boolean) {
  const root = document.querySelector<HTMLElement>('[data-spoon]');
  if (!root) return;
  const body = root.querySelectorAll<SVGPathElement>('[data-spoon-body]');
  const shine = root.querySelector<SVGPathElement>('[data-spoon-shine]')!;
  const ghostA = root.querySelector<SVGPathElement>('[data-spoon-ghost-a]')!;
  const ghostB = root.querySelector<SVGPathElement>('[data-spoon-ghost-b]')!;

  let x = 0; // current bend
  let v = 0; // velocity
  let target = 0;
  let raf = 0;
  let last = 0;

  const draw = (t: number) => {
    const speed = Math.min(1, Math.abs(v) * 0.5);
    const ripple = reduced() ? 0 : Math.min(1, Math.abs(x) * 3) * (0.25 + speed * 0.75);
    const g = spoonPaths(x, ripple, t);
    body.forEach((b) => b.setAttribute('d', g.body));
    shine.setAttribute('d', g.shine);
    ghostA.style.opacity = ghostB.style.opacity = String(reduced() ? 0 : (0.1 + speed * 0.5) * g.ghost);
    ghostA.style.transform = 'translate(' + f(3 * g.ghost) + 'px,0)';
    ghostB.style.transform = 'translate(' + f(-3 * g.ghost) + 'px,0)';
  };

  const step = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    // Spring toward the target. Pressing is slow and heavy; letting go is quicker and bounces a little.
    const k = target ? 22 : 55;
    const c = target ? 7.5 : 5.5;
    v += (k * (target - x) - c * v) * dt;
    x += v * dt;
    draw(now / 1000);
    const resting = !target && Math.abs(x) < 0.002 && Math.abs(v) < 0.01;
    if (resting) { x = 0; v = 0; draw(0); raf = 0; return; }
    // While held the ripple keeps the shape alive, so keep drawing.
    raf = requestAnimationFrame(step);
  };

  const go = (hold: boolean) => {
    if (hold === !!target) return;
    target = hold ? 1 : 0;
    root.setAttribute('aria-pressed', String(hold));
    root.classList.toggle('is-held', hold);
    if (reduced()) { cancelAnimationFrame(raf); raf = 0; x = target; v = 0; draw(0); return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  };

  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { root.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    go(true);
  });
  const release = () => go(false);
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);
  root.addEventListener('lostpointercapture', release);
  root.addEventListener('contextmenu', (e) => e.preventDefault()); // long-press on touch
  root.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) go(true);
  });
  root.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });
  root.addEventListener('blur', release);
  draw(0);
}
