/**
 * The Matrix spoon, standing upright above Projects.
 *
 * Geometry: a bowl on top, a slim neck and a handle going straight down, drawn as an SVG outline
 * computed from a 3D spine (so it can bend toward and away from the viewer as well as sideways).
 *
 * Holding it (mouse, touch, or Space/Enter) plays two phases, and only while held:
 *  1. Resistance: tension builds for ~0.8 s. The spoon trembles harder and harder, chromatic ghosts
 *     flicker around it and cracks of "reality" spread from the neck.
 *  2. Break: a ring flashes at the neck, the tremor fades out and the spoon bends and traces a slow,
 *     hypnotic circle (one turn every ~5 s) for as long as it is held.
 * Letting go stops the circle on the spot and springs the spoon back to upright.
 * With reduced motion it simply holds a static bend while pressed and snaps back on release.
 *
 * `spoonGeometry` is pure: the server uses it to render the resting spoon.
 */

const N = 72; // samples along the spine
const CX = 100; // x of the spoon's axis (viewBox is -20..220)
const BASE_Y = 346; // y of the handle tip
const LEN = 316; // spine length in viewBox units

export const TENSION_SECONDS = 0.8; // how long the resistance lasts before reality breaks
const ORBIT_SECONDS = 5; // one full circle
const ORBIT_AMP = 0.6; // bend angle (rad) of the circling spoon
const PHI0 = Math.PI / 2; // the spoon first leans to the right

export type SpoonPose = {
  /** Bend angle of the top of the spine, radians (0 = upright). */
  amp: number;
  /** Direction of the bend around the vertical axis, radians (orbit angle). */
  phi: number;
  /** Tremor size in viewBox units. */
  shake: number;
  /** Liquid shimmer 0..1. */
  ripple: number;
  /** Reality cracks at the neck, 0..1. */
  fracture: number;
  /** Seconds, drives the tremor and ripple. */
  t: number;
};
export const REST: SpoonPose = { amp: 0, phi: PHI0, shake: 0, ripple: 0, fracture: 0, t: 0 };

const gauss = (s: number, c: number, w: number) => Math.exp(-(((s - c) / w) ** 2));
const smooth = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Where along the spine the bend happens: mostly at the neck, a little along the handle (normalised 0..1). */
const CUM: number[] = (() => {
  const w = Array.from({ length: N }, (_, i) => {
    const s = i / (N - 1);
    return 1.7 * gauss(s, 0.66, 0.11) + 0.5 * gauss(s, 0.4, 0.25) + 0.1;
  });
  let acc = 0;
  const c = w.map((x) => (acc += x));
  return c.map((x) => x / acc);
})();

/** Half-width of the spoon at spine position s (0 = handle tip, 1 = top of the bowl). */
function halfWidth(s: number): number {
  const cap = s < 0.025 ? Math.sqrt(Math.max(0, 1 - ((0.025 - s) / 0.025) ** 2)) : 1;
  const handle = (2.8 + 2.6 * (1 - smooth(0, 0.5, s)) + 3.4 * smooth(0.56, 0.7, s)) * cap * (1 - smooth(0.72, 0.8, s));
  const u = (s - 0.84) / 0.16;
  const bowl = Math.abs(u) < 1 ? 34 * Math.sqrt(1 - u * u) * (1 + 0.1 * u) : 0;
  return Math.max(handle, bowl);
}

type Pt = [number, number];
const f1 = (n: number) => n.toFixed(1);
const ring = (pts: Pt[]) => 'M' + pts.map(([x, y]) => f1(x) + ' ' + f1(y)).join('L');

/** Deterministic pseudo-noise in -1..1 (a few incommensurate sines), cheap and testable. */
const noise = (t: number, k: number) => (Math.sin(t * 181 + k) + 0.8 * Math.sin(t * 277 + k * 2.3) + 0.6 * Math.sin(t * 97 + k * 4.1)) / 2.4;

// Fixed crack directions (degrees) and segment wobble for the neck fracture.
const CRACKS: { a: number; len: number; w: number[] }[] = [
  { a: -78, len: 30, w: [0.5, -0.9, 0.7] },
  { a: -24, len: 24, w: [-0.6, 0.8, -0.4] },
  { a: 18, len: 32, w: [0.9, -0.5, 0.6] },
  { a: 70, len: 22, w: [-0.7, 0.6, -0.8] },
  { a: 118, len: 28, w: [0.6, -0.7, 0.9] },
  { a: 168, len: 26, w: [-0.5, 0.9, -0.6] },
  { a: 214, len: 22, w: [0.8, -0.6, 0.5] },
];

export type SpoonShape = { body: string; dish: string; shine: string; cracks: string; neck: Pt; bowl: Pt };

export function spoonGeometry(p: SpoonPose): SpoonShape {
  const sinP = Math.sin(p.phi);
  const cosP = Math.cos(p.phi);
  const ds = 1 / (N - 1);
  let X = 0;
  let Y = 0;
  let Z = 0;
  const sp: { x: number; y: number; f: number; s: number }[] = [];
  for (let i = 0; i < N; i++) {
    const s = i * ds;
    const a = p.amp * CUM[i] + p.ripple * 0.07 * Math.sin(s * 11 - p.t * 6) * Math.sin(Math.PI * s);
    const dx = Math.sin(a) * sinP;
    const dy = Math.cos(a);
    const dz = Math.sin(a) * cosP;
    if (i > 0) {
      X += dx * LEN * ds;
      Y += dy * LEN * ds;
      Z += dz * LEN * ds;
    }
    const f = 1 + Z / 900; // slight perspective: the part leaning toward us looks bigger
    const tr = p.shake * Math.pow(s, 1.5);
    sp.push({
      x: CX + X * f + tr * noise(p.t, 1),
      y: BASE_Y - Y * f + tr * 0.35 * noise(p.t, 7),
      f,
      s,
    });
  }
  const left: Pt[] = [];
  const right: Pt[] = [];
  const dishL: Pt[] = [];
  const dishR: Pt[] = [];
  const shine: Pt[] = [];
  const shineHandle: Pt[] = [];
  const lean = p.amp * cosP * 0.5; // the dish slides as the bowl turns toward / away from us
  sp.forEach((q, i) => {
    const a = sp[Math.max(0, i - 1)];
    const b = sp[Math.min(N - 1, i + 1)];
    let tx = b.x - a.x;
    let ty = b.y - a.y;
    const m = Math.hypot(tx, ty) || 1;
    tx /= m;
    ty /= m;
    const nx = -ty; // normal (points left of travel direction)
    const ny = tx;
    const w = halfWidth(q.s) * q.f;
    left.push([q.x + nx * w, q.y + ny * w]);
    right.push([q.x - nx * w, q.y - ny * w]);
    if (q.s > 0.72 && q.s < 0.985) {
      const dw = w * 0.7;
      const c = w * 0.16 * lean * 2;
      dishL.push([q.x + nx * (dw + c), q.y + ny * (dw + c)]);
      dishR.push([q.x - nx * (dw - c), q.y - ny * (dw - c)]);
    }
    if (q.s > 0.745 && q.s < 0.95) shine.push([q.x + nx * w * 0.5, q.y + ny * w * 0.5]);
    if (q.s > 0.06 && q.s < 0.58) shineHandle.push([q.x + nx * w * 0.35, q.y + ny * w * 0.35]);
  });
  const body = ring([...left, ...right.slice().reverse()]) + 'Z';
  const dish = ring([...dishL, ...dishR.slice().reverse()]) + 'Z';
  const shn = ring(shine) + ring(shineHandle);
  const neckI = Math.round(0.66 * (N - 1));
  const bowlI = Math.round(0.86 * (N - 1));
  const neck: Pt = [sp[neckI].x, sp[neckI].y];
  const bowl: Pt = [sp[bowlI].x, sp[bowlI].y];

  let cracks = '';
  if (p.fracture > 0.02) {
    for (let k = 0; k < CRACKS.length; k++) {
      const c = CRACKS[k];
      const grow = Math.max(0, Math.min(1, p.fracture * 1.4 - k * 0.07));
      if (grow <= 0) continue;
      const ang = (c.a * Math.PI) / 180;
      let x = neck[0];
      let y = neck[1];
      cracks += 'M' + f1(x) + ' ' + f1(y);
      for (let j = 0; j < 3; j++) {
        const seg = (c.len * 1.4 * grow) / 3;
        const wob = c.w[j] * 0.7 + 0.25 * noise(p.t * 0.6, k + j);
        x += Math.cos(ang + wob) * seg;
        y += Math.sin(ang + wob) * seg * 0.8;
        cracks += 'L' + f1(x) + ' ' + f1(y);
      }
    }
  }
  return { body, dish, shine: shn, cracks, neck, bowl };
}

/** The upright spoon, for server rendering. */
export const spoonRest = () => spoonGeometry(REST);

type Phase = 'idle' | 'tension' | 'orbit' | 'release';

/** Wire up the spoon on the page. `reduced()` is the reduced-motion check. */
export function initSpoon(reduced: () => boolean) {
  const root = document.querySelector<HTMLElement>('[data-spoon]');
  if (!root) return;
  const bodies = root.querySelectorAll<SVGPathElement>('[data-spoon-body]');
  const dish = root.querySelector<SVGPathElement>('[data-spoon-dish]')!;
  const shine = root.querySelector<SVGPathElement>('[data-spoon-shine]')!;
  const cracks = root.querySelector<SVGPathElement>('[data-spoon-cracks]')!;
  const ghostA = root.querySelector<SVGPathElement>('[data-spoon-ghost-a]')!;
  const ghostB = root.querySelector<SVGPathElement>('[data-spoon-ghost-b]')!;
  const burst = root.querySelector<SVGEllipseElement>('[data-spoon-ring]')!;

  let held = false;
  let hold = 0; // seconds held
  let amp = 0;
  let vel = 0;
  let phi = PHI0;
  let tension = 0;
  let brk = 0; // 0..1: how far reality has broken (orbit strength)
  let burstT = 9; // seconds since the break flash
  let raf = 0;
  let last = 0;
  let clock = 0;

  const setPhase = (ph: Phase) => { if (root.dataset.phase !== ph) root.dataset.phase = ph; };

  const draw = (shake: number, ripple: number, fracture: number) => {
    const g = spoonGeometry({ amp, phi, shake, ripple, fracture, t: clock });
    bodies.forEach((b) => b.setAttribute('d', g.body));
    dish.setAttribute('d', g.dish);
    shine.setAttribute('d', g.shine);
    cracks.setAttribute('d', g.cracks);
    // Chromatic fracture: the ghosts split apart with tension, then calm to a faint shimmer while circling.
    const split = tension * (1 - brk) * 5.5 + brk * 2;
    const flick = 0.55 + 0.45 * Math.sin(clock * 61);
    ghostA.style.transform = 'translate(' + f1(split * flick) + 'px,' + f1(-split * 0.2) + 'px)';
    ghostB.style.transform = 'translate(' + f1(-split * flick) + 'px,' + f1(split * 0.2) + 'px)';
    ghostA.style.opacity = ghostB.style.opacity = String(Math.min(0.7, split * 0.12));
    cracks.style.opacity = String(Math.min(1, fracture * 1.4) * (0.6 + 0.4 * Math.sin(clock * 83)));
    if (burstT < 0.8) {
      const k = burstT / 0.8;
      burst.setAttribute('cx', f1(g.neck[0]));
      burst.setAttribute('cy', f1(g.neck[1]));
      burst.setAttribute('rx', f1(8 + 80 * k));
      burst.setAttribute('ry', f1(3 + 26 * k));
      burst.style.opacity = String((1 - k) * 0.9);
    } else burst.style.opacity = '0';
    root.style.setProperty('--tn', (tension * (1 - brk * 0.5) + brk * 0.45).toFixed(3));
  };

  const drawRest = () => {
    amp = 0; vel = 0; tension = 0; brk = 0; burstT = 9;
    draw(0, 0, 0);
    root.style.setProperty('--tn', '0');
    setPhase('idle');
  };

  const step = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    clock += dt;
    if (held) {
      hold += dt;
      tension = smooth(0, TENSION_SECONDS, hold);
      const was = brk;
      brk = smooth(TENSION_SECONDS, TENSION_SECONDS + 1, hold);
      if (was === 0 && brk > 0) burstT = 0; // reality breaks: flash the ring
      phi += brk * ((Math.PI * 2) / ORBIT_SECONDS) * dt; // circles only while held, easing in from standstill
    } else {
      // Let go: the circle stops where it is; tension and break drain away quickly.
      tension = Math.max(0, tension - dt * 6);
      brk = Math.max(0, brk - dt * 2.2);
    }
    burstT += dt;
    const target = held ? 0.1 * tension * (1 - brk) + ORBIT_AMP * brk : 0;
    const k = held ? 34 : 64;
    const c = held ? 8 : 5.6;
    vel += (k * (target - amp) - c * vel) * dt;
    amp += vel * dt;
    const shake = held ? tension * (1 - 0.88 * brk) * 5.5 : 0;
    const ripple = held ? brk * 0.6 : 0;
    const fracture = held ? tension * (1 - brk) : 0;
    draw(shake, ripple, fracture);
    setPhase(held ? (brk > 0 ? 'orbit' : 'tension') : 'release');
    const resting = !held && Math.abs(amp) < 0.002 && Math.abs(vel) < 0.01 && tension === 0 && brk === 0 && burstT > 0.8;
    if (resting) { drawRest(); raf = 0; return; }
    raf = requestAnimationFrame(step);
  };

  const go = (hold_: boolean) => {
    if (hold_ === held) return;
    held = hold_;
    root.setAttribute('aria-pressed', String(held));
    root.classList.toggle('is-held', held);
    if (held) { hold = 0; if (Math.abs(amp) < 0.02) phi = PHI0; }
    if (reduced()) {
      cancelAnimationFrame(raf);
      raf = 0;
      if (held) {
        amp = 0.42; phi = PHI0; vel = 0; tension = 0; brk = 0; burstT = 9;
        draw(0, 0, 0);
        setPhase('orbit');
      } else drawRest();
      return;
    }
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
  drawRest();
}
