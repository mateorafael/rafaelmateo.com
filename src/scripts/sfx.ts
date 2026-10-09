/**
 * Hover / click sound effects, synthesized with the Web Audio API (no audio files).
 *
 * ── Tweaking the palette ─────────────────────────────────────────────────────────
 *  - SOUNDS: one function per sound. Each schedules oscillators/noise on `o.out` starting
 *    at time `o.t` and returns its length in seconds. Levels are absolute gains (keep peaks
 *    around 0.03-0.08 so they sit under the music); MASTER scales everything.
 *  - RULES: which element plays which sound on hover (first matching rule wins; the
 *    innermost matching element under the pointer is used, so a tag inside a panel ticks
 *    instead of scanning).
 *  - CLICK_RULES: which elements play a short "press" on click/tap.
 *  - Timing guards: PER_ELEMENT_MS, MIN_GAP_MS, MAX_PER_SEC.
 *
 * Sound only plays when the music is on (the status-bar toggle isn't "off"). The AudioContext
 * is created after the intro gate is entered, inside a user gesture. Hover sounds are desktop
 * only (fine pointer); taps on buttons can still play the press sound.
 */

export type Ctx = { ctx: BaseAudioContext; out: AudioNode; t: number; r: () => number };
type Sound = (o: Ctx) => number;

export const MASTER = 0.9;
const PER_ELEMENT_MS = 110; // same element can't retrigger faster than this
const MIN_GAP_MS = 45; // any two hover sounds
const MAX_PER_SEC = 10; // global cap
const QUIET_AFTER_ARM_MS = 2000; // let the gate's startup sound finish before hovers play

/* ------------------------------------------------------------------ building blocks -- */
const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ctx: BaseAudioContext) {
  let b = noiseCache.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate);
    const d = b.getChannelData(0);
    let seed = 1234567;
    for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 2147483647) * 2 - 1; }
    noiseCache.set(ctx, b);
  }
  return b;
}
/** Gain node with a quick attack / exponential decay envelope. */
function env(o: Ctx, start: number, attack: number, peak: number, len: number, dest: AudioNode = o.out) {
  const g = o.ctx.createGain();
  g.gain.value = 0; // silent before the envelope starts
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(peak, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + len);
  g.connect(dest);
  return g;
}
function osc(o: Ctx, type: OscillatorType, freq: number, start: number, len: number, dest: AudioNode) {
  const n = o.ctx.createOscillator();
  n.type = type;
  n.frequency.setValueAtTime(freq, start);
  n.connect(dest);
  n.start(start); n.stop(start + len + 0.02);
  return n;
}
function filter(o: Ctx, type: BiquadFilterType, freq: number, q = 0.7, dest: AudioNode = o.out) {
  const f = o.ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  f.connect(dest);
  return f;
}
function noiseBurst(o: Ctx, start: number, len: number, dest: AudioNode) {
  const s = o.ctx.createBufferSource();
  s.buffer = noise(o.ctx);
  s.connect(dest);
  s.start(start, o.r() * 0.3, len + 0.02);
  return s;
}
/** A tiny transient click (very short filtered noise). */
function click(o: Ctx, start: number, level: number, freq = 3500) {
  noiseBurst(o, start, 0.006, filter(o, 'highpass', freq, 0.7, env(o, start, 0.0005, level, 0.006)));
}

/* --------------------------------------------------------------------------- palette -- */
export const SOUNDS = {
  /** Nav links / workspace numbers: short high blip with an upward chirp. */
  blip(o) {
    const t = o.t, len = 0.045;
    const lp = filter(o, 'lowpass', 5200, 0.8, env(o, t, 0.002, 0.035, len));
    const n = osc(o, 'square', 1500 * (1 + (o.r() - 0.5) * 0.04), t, len, lp);
    n.frequency.exponentialRampToValueAtTime(2500, t + 0.025);
    return len;
  },
  /** Buttons: two-tone digital chirp (low → high). */
  chirp(o) {
    const t = o.t;
    const lp = filter(o, 'lowpass', 4200, 0.9);
    osc(o, 'square', 880, t, 0.035, env(o, t, 0.002, 0.03, 0.04, lp));
    osc(o, 'square', 1320, t + 0.04, 0.045, env(o, t + 0.04, 0.002, 0.032, 0.05, lp));
    osc(o, 'triangle', 2640, t + 0.04, 0.03, env(o, t + 0.04, 0.001, 0.012, 0.03));
    return 0.095;
  },
  /** Panels/windows: soft low scan sweep (band-passed noise) with a tiny click. */
  scan(o) {
    const t = o.t, len = 0.14;
    const bp = filter(o, 'bandpass', 380, 4, env(o, t, 0.03, 0.07, len));
    bp.frequency.setValueAtTime(380, t);
    bp.frequency.exponentialRampToValueAtTime(1900, t + len);
    noiseBurst(o, t, len, bp);
    const hum = osc(o, 'sine', 140, t, len, env(o, t, 0.02, 0.018, len));
    hum.frequency.exponentialRampToValueAtTime(210, t + len);
    click(o, t, 0.035, 2800);
    return len;
  },
  /** Project card, Mateo & Co.: lower, calmer stepped arpeggio (soft triangle). */
  glitchCalm(o) {
    const t = o.t, step = 0.022, notes = [220, 330, 277, 440, 330];
    const lp = filter(o, 'lowpass', 1600, 1.2, env(o, t, 0.004, 0.06, step * notes.length + 0.03));
    const n = osc(o, 'triangle', notes[0], t, step * notes.length + 0.03, lp);
    notes.forEach((f, i) => n.frequency.setValueAtTime(f, t + i * step));
    return step * notes.length + 0.03;
  },
  /** Project card, DoctoresRD: brighter bit-crushed glitch (fast square steps + noise grains). */
  glitchBright(o) {
    const t = o.t, step = 0.014, notes = [660, 1320, 990, 1760, 880, 1480, 1175];
    const len = step * notes.length + 0.02;
    const bp = filter(o, 'bandpass', 2400, 0.8, env(o, t, 0.002, 0.05, len));
    const n = osc(o, 'square', notes[0], t, len, bp);
    notes.forEach((f, i) => n.frequency.setValueAtTime(f, t + i * step));
    // crushed grains: gated noise every other step
    for (let i = 0; i < notes.length; i += 2) {
      const s = t + i * step;
      noiseBurst(o, s, step * 0.5, filter(o, 'highpass', 3000, 0.7, env(o, s, 0.0005, 0.022, step * 0.5)));
    }
    return len;
  },
  /** Skill tags / interest tiles / timeline items: tiny keyboard tick, random pitch. */
  tick(o) {
    const t = o.t, k = 0.85 + o.r() * 0.3;
    click(o, t, 0.04, 2500 * k);
    osc(o, 'sine', 1900 * k, t, 0.018, env(o, t, 0.001, 0.02, 0.018));
    return 0.03;
  },
  /** Click/tap on a button or link. */
  press(o) {
    const t = o.t;
    click(o, t, 0.04, 2000);
    osc(o, 'square', 1200, t, 0.02, filter(o, 'lowpass', 3000, 0.7, env(o, t, 0.001, 0.025, 0.025)));
    return 0.035;
  },
  /** DoctoresRD card opens: ascending "file open" confirm. */
  open(o) {
    const t = o.t, notes = [523, 784, 1047];
    const lp = filter(o, 'lowpass', 5000, 0.8);
    notes.forEach((f, i) => osc(o, 'square', f, t + i * 0.04, 0.05, env(o, t + i * 0.04, 0.002, 0.028, 0.06, lp)));
    const bp = filter(o, 'bandpass', 600, 2, env(o, t, 0.02, 0.03, 0.14));
    bp.frequency.exponentialRampToValueAtTime(3000, t + 0.14);
    noiseBurst(o, t, 0.14, bp);
    return 0.15;
  },
  /** Card closes: the reverse (descending, sweep down). */
  close(o) {
    const t = o.t, notes = [1047, 784, 523];
    const lp = filter(o, 'lowpass', 5000, 0.8);
    notes.forEach((f, i) => osc(o, 'square', f, t + i * 0.04, 0.05, env(o, t + i * 0.04, 0.002, 0.024, 0.06, lp)));
    const bp = filter(o, 'bandpass', 3000, 2, env(o, t, 0.02, 0.026, 0.14));
    bp.frequency.exponentialRampToValueAtTime(600, t + 0.14);
    noiseBurst(o, t, 0.14, bp);
    return 0.15;
  },
  /** Gate button press: deep power-up hum. */
  hum(o) {
    const t = o.t, len = 0.15;
    const lp = filter(o, 'lowpass', 180, 6, env(o, t, 0.06, 0.06, len));
    lp.frequency.setValueAtTime(180, t);
    lp.frequency.exponentialRampToValueAtTime(1100, t + len);
    const a = osc(o, 'sawtooth', 55, t, len, lp);
    const b = osc(o, 'sawtooth', 110.6, t, len, lp);
    a.frequency.exponentialRampToValueAtTime(82, t + len);
    b.frequency.exponentialRampToValueAtTime(165, t + len);
    return len;
  },
  /** Gate click: startup (rising sweep + chime), layered with the music fade-in. */
  startup(o) {
    const t = o.t;
    const sweepEnv = env(o, t, 0.08, 0.06, 0.45);
    const lp = filter(o, 'lowpass', 300, 3, sweepEnv);
    lp.frequency.exponentialRampToValueAtTime(2400, t + 0.4);
    const s = osc(o, 'sawtooth', 70, t, 0.45, lp);
    s.frequency.exponentialRampToValueAtTime(280, t + 0.4);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const s0 = t + 0.18 + i * 0.06;
      osc(o, 'triangle', f, s0, 0.35, env(o, s0, 0.004, 0.035, 0.35));
      osc(o, 'sine', f * 2, s0, 0.2, env(o, s0, 0.002, 0.01, 0.2));
    });
    click(o, t, 0.04, 2500);
    return 0.72;
  },
} satisfies Record<string, Sound>;
export type SoundName = keyof typeof SOUNDS;

/* ----------------------------------------------------------------------------- rules -- */
export const RULES: [string, SoundName | ((el: Element) => SoundName)][] = [
  ['#gate-enter', 'hum'],
  ['.ws, .hint, .bar__brand, .foot__links a', 'blip'],
  ['.btn, .carousel__btn, .carousel__dot, .lang__btn, .music, .card__close, .contact__list a, .gate__alt', 'chirp'],
  ['.tag, .pkg__list li, .interest, .timeline > li', 'tick'],
  ['.card--company', 'glitchCalm'],
  ['.card--product', (el) => ((el as HTMLElement).dataset.project === 'doctoresrd' ? 'glitchBright' : 'glitchCalm')],
  ['.win', 'scan'],
];
export const CLICK_RULES = '.ws, .hint, .bar__brand, .foot__links a, .btn, .carousel__btn, .carousel__dot, .lang__btn, .music, .contact__list a';
const ALL = RULES.map(([s]) => s).join(', ');
export function soundFor(el: Element): SoundName | null {
  for (const [sel, s] of RULES) if (el.matches(sel)) return typeof s === 'function' ? s(el) : s;
  return null;
}

/** Render one sound into any (Offline)AudioContext. Returns its length in seconds. */
export function render(ctx: BaseAudioContext, dest: AudioNode, name: SoundName, t = ctx.currentTime, r = Math.random) {
  const g = ctx.createGain();
  g.gain.value = MASTER;
  g.connect(dest);
  return SOUNDS[name]({ ctx, out: g, t: t + 0.005, r });
}

/* ------------------------------------------------------------------------- controller -- */
export type Sfx = { arm: () => void; play: (name: SoundName, opts?: { force?: boolean }) => void };
export function initSfx(opts: { enabled: () => boolean; duck?: (ms: number) => void }): Sfx {
  let ctx: AudioContext | null = null;
  let armed = false;
  let quietUntil = 0;
  const recent: number[] = [];
  let lastAny = 0;
  const lastByEl = new WeakMap<Element, number>();
  let current: Element | null = null;

  const unlock = () => {
    if (ctx || !armed) return;
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (AC) ctx = new AC();
  };
  const play: Sfx['play'] = (name, o = {}) => {
    if (!o.force && !opts.enabled()) return;
    unlock();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const len = render(ctx, ctx.destination, name);
    opts.duck?.(len * 1000 + 60);
    document.dispatchEvent(new CustomEvent('sfx', { detail: name }));
  };
  // Called once the gate is entered (from inside its click handler).
  const arm = () => { if (!armed) quietUntil = performance.now() + QUIET_AFTER_ARM_MS; armed = true; if (opts.enabled()) unlock(); };

  // Any later gesture (e.g. turning music on after entering silently) may create the context.
  // Bubble phase, so the music toggle has already updated its state.
  const onGesture = () => { if (armed && opts.enabled()) unlock(); };
  addEventListener('pointerup', onGesture);
  addEventListener('keydown', onGesture);

  // Hover: fine pointers only, innermost item, no retrigger inside the same item, throttled.
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || !fine.matches) return;
    const item = (e.target as Element | null)?.closest?.(ALL) ?? null;
    if (item === current) return;
    const prev = current;
    current = item;
    // Moving back out into a container you were already inside (tag → its panel) is silent.
    if (!item || (prev && item.contains(prev))) return;
    if (!armed || !opts.enabled() || item.closest('[inert]')) return;
    const now = performance.now();
    if (now < quietUntil) return;
    if (now - (lastByEl.get(item) ?? -1e9) < PER_ELEMENT_MS || now - lastAny < MIN_GAP_MS) return;
    while (recent.length && now - recent[0] > 1000) recent.shift();
    if (recent.length >= MAX_PER_SEC) return;
    const name = soundFor(item);
    if (!name) return;
    lastByEl.set(item, now); lastAny = now; recent.push(now);
    play(name);
  });
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) current = null; });

  // Click / tap on buttons and links: short press (after the target's own handler ran).
  document.addEventListener('click', (e) => {
    if (!armed) return;
    const el = (e.target as Element | null)?.closest?.(CLICK_RULES);
    if (el) play('press');
  });

  return { arm, play };
}
