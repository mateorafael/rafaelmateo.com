/**
 * Home page behaviour (bundled by Astro, runs after parse):
 *  - Matrix rain canvas (hand-rolled, throttled, pauses when hidden / reduced motion)
 *  - Intro gate ("Enter the Matrix") that starts the background music + falling-rain transition
 *  - Background music toggle in the status bar (remembers the visitor's choice)
 *  - Hero name decode/scramble
 *  - Language toggle, clock, keyboard shortcuts 1-4, active-workspace tracking
 *  - DoctoresRD-style expandable project cards (aria-expanded, Esc to close)
 *  - The Matrix spoon above Projects (hold: it trembles, then slowly circles; src/scripts/spoon.ts)
 *  - Reveal-on-scroll for panels
 *  - Synthesized hover/click sound effects (src/scripts/sfx.ts), only while the music is on
 */
import { initSfx, type Sfx } from './sfx';
import { initRabbit } from './rabbit';
import { initFight } from './fight';
import { initTrinity } from './trinity';
import { initSpoon } from './spoon';

/**
 * Look up a dotted key (`a11y.musicOn`, `gate.mute`) in the dictionary
 * HomePage.astro stashes on `window.__i18n`.
 */
function i18nLookup(lang: string | undefined, key: string): string | undefined {
  const root = lang ? window.__i18n?.[lang] : undefined;
  const v = key.split('.').reduce<I18nNode | undefined>((o, x) => {
    if (o && typeof o === 'object' && x in o) return o[x];
    return undefined;
  }, root);
  return typeof v === 'string' ? v : undefined;
}

const root = document.documentElement;
const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reduceMQ.matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------------------------------------------------------------- rain -- */
function startRain() {
  const canvas = document.getElementById('rain') as HTMLCanvasElement | null;
  if (!canvas) return;
  // Desktop + mouse: interactive field renderer. Touch / small screens / reduced motion: the
  // original lightweight trail renderer (unchanged, throttled).
  if (finePointer && innerWidth >= 760 && !reduced()) startRainField(canvas);
  else startRainClassic(canvas);
}

/**
 * Interactive rain (fine pointers only).
 * Every glyph has a fixed grid cell; a bright "head" walks down each column and lights a fading
 * trail (classic Matrix look). Glyphs are blitted from a pre-rendered atlas (one drawImage each,
 * ~1k per frame), which leaves room for per-glyph effects:
 *  - pointer field: glyphs within R px are pushed outward with a smoothstep falloff (plus a little
 *    swirl) and whiten towards the centre; position/strength are eased so it bends, never jitters.
 *  - box field: while a panel is hovered, glyphs in a band just outside its border are nudged
 *    outward and lit by a ripple that travels along the edge.
 * Runs at 60fps while something is interacting, 30fps otherwise; pauses when the tab is hidden.
 */
function startRainField(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  canvas.classList.add('rain--field');
  const glyphs = [...(canvas.dataset.glyphs || '01')];
  const kanji = [...'作創数知道'];
  const all = [...glyphs, ...kanji];
  const CELL = 18;
  const R = 150; // pointer radius (px)
  const PUSH = 52; // max pointer displacement (px)
  const BAND = 64; // box field band outside the border (px)
  const BASE = 0.36; // max alpha of an ordinary glyph (the canvas itself is opaque now)
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const BG = '#060a08';
  const COLORS = ['#00d887', '#b8ffe0', '#ffffff']; // trail · head · hot
  let atlas: HTMLCanvasElement;
  const AC = Math.ceil(CELL * dpr); // atlas cell in device px
  const buildAtlas = () => {
    atlas = document.createElement('canvas');
    atlas.width = AC * all.length; atlas.height = AC * COLORS.length;
    const g = atlas.getContext('2d')!;
    g.scale(dpr, dpr);
    g.font = `${CELL - 3}px DotGothic16, "MS Gothic", "Noto Sans JP", monospace`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    COLORS.forEach((c, row) => {
      g.fillStyle = c;
      all.forEach((ch, i) => g.fillText(ch, i * CELL + CELL / 2, row * CELL + CELL / 2 + 1));
    });
  };
  buildAtlas();

  type Col = { y: number; v: number; len: number; on: boolean; g: Uint8Array };
  const N = 64; // glyph ring per column (row r shows g[r % N])
  let w = 0, h = 0, cols: Col[] = [];
  const newCol = (spread: boolean): Col => {
    const g = new Uint8Array(N);
    for (let i = 0; i < N; i++) g[i] = Math.random() < 0.03 ? glyphs.length + ((Math.random() * kanji.length) | 0) : (Math.random() * glyphs.length) | 0;
    const rows = h / CELL;
    return { y: spread ? Math.random() * rows * 1.5 - rows * 0.3 : -Math.random() * rows * 0.6, v: 7 + Math.random() * 15, len: 8 + ((Math.random() * 22) | 0), on: Math.random() < 0.72, g };
  };
  const resize = () => {
    w = innerWidth; h = innerHeight;
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const n = Math.ceil(w / CELL);
    if (cols.length > n) cols.length = n;
    while (cols.length < n) cols.push(newCol(true));
  };

  // Pointer state: target (raw) and eased values.
  let tx = -9999, ty = -9999, px = -9999, py = -9999, ps = 0, pTarget = 0;
  let pendingMove = false;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY; pTarget = 1;
    if (px < -999) { px = tx; py = ty; }
    if (!pendingMove) { pendingMove = true; wake(); }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pTarget = 0; });
  addEventListener('blur', () => { pTarget = 0; });

  // Hovered box (any terminal window or project card).
  let box: Element | null = null, bs = 0;
  let rect = { l: 0, t: 0, r: 0, b: 0 };
  const BOXES = '.win, .card';
  document.addEventListener('pointerover', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse') return;
    const el = (e.target as Element).closest?.(BOXES);
    // Innermost box wins; ignore boxes inside the gate overlay.
    if (el && el !== box && !el.closest('#gate')) { box = el; wake(); }
  });
  document.addEventListener('pointerout', (e) => {
    if (!box) return;
    const to = (e as PointerEvent).relatedTarget as Element | null;
    if (!to || !box.contains(to)) { const next = to?.closest?.(BOXES); box = next && !next.closest('#gate') ? next : null; }
  });

  let raf = 0, last = 0, lastDraw = 0, running = false;
  // ?rainDebug exposes timing counters on window.__rainField (used by the headless tests).
  const debug = location.search.includes('rainDebug') ? { n: 0, total: 0, max: 0 } : null;
  const smooth = (x: number) => x * x * (3 - 2 * x);

  function draw(t: number) {
    const t0 = performance.now();
    const dt = Math.min(0.05, (t - (lastDraw || t)) / 1000);
    lastDraw = t;
    // Ease pointer + strengths (frame-rate independent).
    const kp = 1 - Math.exp(-dt * 10);
    px += (tx - px) * kp; py += (ty - py) * kp;
    ps += (pTarget - ps) * (1 - Math.exp(-dt * (pTarget > ps ? 6 : 3)));
    bs += ((box ? 1 : 0) - bs) * (1 - Math.exp(-dt * (box ? 7 : 4)));
    if (box) { const r = box.getBoundingClientRect(); rect = { l: r.left, t: r.top, r: r.right, b: r.bottom }; }
    const pOn = ps > 0.01, bOn = bs > 0.01;

    ctx!.globalAlpha = 1;
    ctx!.fillStyle = BG;
    ctx!.fillRect(0, 0, canvas.width, canvas.height);
    const rows = h / CELL;
    const wave = t / 1000;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (!c.on) { if (Math.random() < 0.003) c.on = true; continue; }
      c.y += c.v * dt;
      if (c.y - c.len > rows) { Object.assign(c, newCol(false), { g: c.g }); continue; }
      if (Math.random() < 0.25) c.g[(Math.random() * N) | 0] = (Math.random() * glyphs.length) | 0; // flicker
      const x0 = i * CELL;
      const cx = x0 + CELL / 2;
      const nearP = pOn && Math.abs(cx - px) < R + 4;
      const nearB = bOn && cx > rect.l - BAND && cx < rect.r + BAND;
      const head = Math.floor(c.y);
      for (let k = 0; k < c.len; k++) {
        const row = head - k;
        if (row < 0) break;
        const y0 = row * CELL;
        if (y0 > h) continue;
        const fade = 1 - k / c.len;
        let a = BASE * fade * fade * (k === 0 ? 1.6 : 1);
        let color = k === 0 ? 1 : 0;
        let ox = 0, oy = 0;
        const cy = y0 + CELL / 2;
        if (nearP) {
          const dx = cx - px, dy = cy - py, d = Math.hypot(dx, dy);
          if (d < R) {
            const f = smooth(1 - d / R) * ps;
            const inv = d > 0.001 ? 1 / d : 0;
            const push = PUSH * f;
            ox += dx * inv * push - dy * inv * push * 0.22; // outward + a little swirl
            oy += dy * inv * push + dx * inv * push * 0.22;
            a += (0.95 - a) * f * 0.85;
            if (f > 0.5) color = 2; else if (f > 0.18 && color < 1) color = 1;
          }
        }
        if (nearB) {
          const qx = Math.max(rect.l - cx, 0, cx - rect.r), qy = Math.max(rect.t - cy, 0, cy - rect.b);
          if (qx + qy > 0) {
            const d = Math.hypot(qx, qy);
            if (d < BAND) {
              const f = smooth(1 - d / BAND) * bs;
              const ripple = 0.55 + 0.45 * Math.sin(wave * 5 - (cx + cy) * 0.035);
              const nx = cx < rect.l ? -qx : cx > rect.r ? qx : 0;
              const ny = cy < rect.t ? -qy : cy > rect.b ? qy : 0;
              ox += (nx / d) * 10 * f; oy += (ny / d) * 10 * f;
              a += (0.9 - a) * f * ripple * 0.8;
              if (f * ripple > 0.55) color = 2; else if (f > 0.2 && color < 1) color = 1;
            }
          }
        }
        ctx!.globalAlpha = a > 1 ? 1 : a;
        const gi = c.g[row % N];
        ctx!.drawImage(atlas, gi * AC, color * AC, AC, AC, Math.round((x0 + ox) * dpr), Math.round((y0 + oy) * dpr), AC, AC);
      }
    }
    if (pOn) lens();
    if (bOn) traceBorder(t);
    pendingMove = false;
    if (debug) { const dt2 = performance.now() - t0; debug.n++; debug.total += dt2; debug.max = Math.max(debug.max, dt2); }
    return pOn || bOn || pTarget > 0 || box !== null;
  }

  // The "lens": around the pointer, the latent glyph grid becomes faintly visible and bends
  // outward with the same field, so there's always code flowing around the cursor, even in gaps
  // between falling columns. ~250 blits.
  function lens() {
    const i0 = Math.max(0, Math.floor((px - R) / CELL)), i1 = Math.min(cols.length - 1, Math.floor((px + R) / CELL));
    const r0 = Math.max(0, Math.floor((py - R) / CELL)), r1 = Math.floor((py + R) / CELL);
    for (let i = i0; i <= i1; i++) {
      const g = cols[i].g, cx = i * CELL + CELL / 2;
      for (let row = r0; row <= r1; row++) {
        const cy = row * CELL + CELL / 2, dx = cx - px, dy = cy - py, d = Math.hypot(dx, dy);
        if (d >= R) continue;
        const f = smooth(1 - d / R) * ps;
        const inv = d > 0.001 ? 1 / d : 0, push = PUSH * f;
        const ox = dx * inv * push - dy * inv * push * 0.22, oy = dy * inv * push + dx * inv * push * 0.22;
        // brightest on the ring the glyphs are pushed into, fading towards the edge of the field
        const a = 0.42 * Math.pow(f, 1.4) * (0.6 + 0.4 * Math.sin(row * 1.7 + i * 2.3 + lastDraw / 260));
        if (a < 0.02) continue;
        ctx!.globalAlpha = a;
        ctx!.drawImage(atlas, g[row % N] * AC, (f > 0.55 ? 2 : 1) * AC, AC, AC, Math.round((cx - CELL / 2 + ox) * dpr), Math.round((cy - CELL / 2 + oy) * dpr), AC, AC);
      }
    }
    ctx!.globalAlpha = 1;
  }

  // Glyphs that trace the hovered box's outline: a faint ring plus a bright "comet" that runs
  // around the perimeter (two heads, opposite each other). ~100 blits for a typical panel.
  const traceG = new Uint8Array(512).map(() => (Math.random() * glyphs.length) | 0);
  function traceBorder(t: number) {
    const gap = 9, l = rect.l - gap - CELL / 2, tp = rect.t - gap - CELL / 2, r = rect.r + gap - CELL / 2, b = rect.b + gap - CELL / 2;
    const W = r - l, H = b - tp, P = 2 * (W + H);
    if (P <= 0) return;
    const step = CELL * 1.05, n = Math.min(500, Math.floor(P / step));
    const head = ((t / 1000) * 0.22) % 1; // laps per second
    for (let j = 0; j < n; j++) {
      const u = j / n;
      let d = u * P, x: number, y: number;
      if (d < W) { x = l + d; y = tp; } else if ((d -= W) < H) { x = r; y = tp + d; } else if ((d -= H) < W) { x = r - d; y = b; } else { d -= W; x = l; y = b - d; }
      if (y < -CELL || y > h || x < -CELL || x > w) continue;
      // distance (0..0.5) to the nearest comet head along the loop
      const dd = Math.min(Math.abs(((u - head + 1.5) % 1) - 0.5), Math.abs(((u - head + 1) % 1) - 0.5));
      const comet = Math.max(0, 1 - dd / 0.09);
      const a = bs * (0.1 + 0.75 * comet * comet);
      if (a < 0.03) continue;
      if (Math.random() < 0.02) traceG[j] = (Math.random() * glyphs.length) | 0;
      ctx!.globalAlpha = a;
      ctx!.drawImage(atlas, traceG[j] * AC, (comet > 0.6 ? 2 : comet > 0.15 ? 1 : 0) * AC, AC, AC, Math.round(x * dpr), Math.round(y * dpr), AC, AC);
    }
    ctx!.globalAlpha = 1;
  }

  function loop(t: number) {
    raf = requestAnimationFrame(loop);
    const interactive = ps > 0.01 || bs > 0.01 || pTarget > 0 || box !== null;
    if (!interactive && t - last < 1000 / 30) return; // idle: 30fps is plenty for falling rain
    last = t;
    draw(t);
  }
  function wake() { if (!running && !document.hidden) play(); }
  function play() { if (running) return; running = true; lastDraw = 0; raf = requestAnimationFrame(loop); }
  function pause() { running = false; cancelAnimationFrame(raf); }

  resize();
  play();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(resize, 150); });
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
  document.fonts?.load(`16px DotGothic16`, 'ｱ').then(buildAtlas).catch(() => {});
  if (debug) window.__rainField = { debug, get state() { return { px, py, ps, bs, box: box?.className, cols: cols.length }; } };
}

function startRainClassic(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const glyphs = [...(canvas.dataset.glyphs || '01')];
  const kanji = '作創数知道';
  const mobile = innerWidth < 760 || !finePointer;
  const size = mobile ? 15 : 17; // glyph cell (CSS px)
  const fps = mobile ? 14 : 22;
  const density = mobile ? 0.45 : 0.75; // share of columns that are active
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
  let w = 0, h = 0, cols = 0;
  let drops: { y: number; speed: number; active: boolean; len: number }[] = [];
  let raf = 0, last = 0, running = false;

  const BG = '#060a08';
  function resize() {
    w = innerWidth; h = innerHeight;
    canvas!.width = Math.floor(w * dpr); canvas!.height = Math.floor(h * dpr);
    canvas!.style.width = w + 'px'; canvas!.style.height = h + 'px';
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.fillStyle = BG; ctx!.fillRect(0, 0, w, h);
    ctx!.font = `${size - 2}px DotGothic16, "MS Gothic", "Noto Sans JP", monospace`;
    ctx!.textBaseline = 'top';
    cols = Math.ceil(w / size);
    drops = Array.from({ length: cols }, () => ({
      y: Math.random() * (h / size) * 1.6 - (h / size) * 0.6, // some columns already mid-screen
      speed: 0.35 + Math.random() * 0.75,
      active: Math.random() < density,
      len: 0,
    }));
  }

  function frame(staticFrame = false) {
    // Fade previous frame → trails.
    ctx!.fillStyle = 'rgba(6,10,8,0.16)';
    ctx!.fillRect(0, 0, w, h);
    for (let i = 0; i < cols; i++) {
      const d = drops[i];
      if (!d.active) { if (Math.random() < 0.002) d.active = true; continue; }
      const x = i * size, y = Math.floor(d.y) * size;
      const ch = Math.random() < 0.025 ? kanji[(Math.random() * kanji.length) | 0] : glyphs[(Math.random() * glyphs.length) | 0];
      // Head glyph is bright, the trail is phosphor green (dimmed globally via CSS opacity).
      ctx!.fillStyle = Math.random() < 0.9 ? '#b8ffe0' : '#ffffff';
      ctx!.fillText(ch, x, y);
      ctx!.fillStyle = '#00d887';
      ctx!.fillText(glyphs[(Math.random() * glyphs.length) | 0], x, y - size);
      d.y += d.speed;
      if (y > h && Math.random() > 0.975) {
        d.y = Math.random() * -20; d.speed = 0.35 + Math.random() * 0.75;
        d.active = Math.random() < density;
      }
    }
    if (staticFrame) return;
  }

  function loop(t: number) {
    raf = requestAnimationFrame(loop);
    if (t - last < 1000 / fps) return;
    last = t;
    frame();
  }
  function play() { if (running || reduced()) return; running = true; raf = requestAnimationFrame(loop); }
  function pause() { running = false; cancelAnimationFrame(raf); }
  function still() {
    // Reduced motion: a single, faint, static field of glyphs.
    pause(); resize();
    for (let k = 0; k < 10; k++) { drops.forEach((d) => (d.y = Math.random() * (h / size))); frame(true); }
  }

  resize();
  if (reduced()) still(); else play();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(() => { resize(); if (reduced()) still(); }, 150); });
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
  reduceMQ.addEventListener('change', () => (reduced() ? still() : play()));
  // Re-measure glyph font once DotGothic16 is ready (first frames may use a fallback).
  document.fonts?.load(`16px DotGothic16`, 'ｱ').then(() => ctx!.font = `${size - 2}px DotGothic16, monospace`).catch(() => {});
}

/* ------------------------------------------------------------- decode -- */
const SCRAMBLE = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ01#%&@$*+=<>/\\|ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function decode(el: HTMLElement, delay = 0, duration = 900) {
  const final = el.dataset.final || el.textContent || '';
  if (reduced()) { el.textContent = final; return; }
  const start = performance.now() + delay;
  el.classList.add('is-decoding');
  const tick = (now: number) => {
    const p = Math.min(1, Math.max(0, (now - start) / duration));
    const settled = Math.floor(p * final.length);
    let out = '';
    for (let i = 0; i < final.length; i++) {
      out += i < settled || final[i] === ' ' ? final[i] : SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(tick);
    else { el.textContent = final; el.classList.remove('is-decoding'); }
  };
  requestAnimationFrame(tick);
}
function runHeroIntro() {
  root.classList.add('intro');
  document.querySelectorAll<HTMLElement>('.decode').forEach((el, i) => decode(el, i * 220));
}

/* ---------------------------------------------------- lang + clock -- */
/**
 * Wire the EN/ES links so a plain click switches language in place (no reload,
 * no intro gate) and updates the URL. Modifier-clicks and middle-clicks keep
 * their normal "open the other language in a new tab" behaviour.
 */
function initLang() {
  // EN/ES are real links (/ and /es/), so crawlers and new tabs get the server-rendered page.
  // A plain click switches instantly instead (no reload, no intro gate) and updates the URL.
  document.querySelectorAll<HTMLAnchorElement>('.lang__btn').forEach((b) =>
    b.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      window.__setLang?.(b.dataset.lang || 'en', true, true);
    }),
  );
  // Back/forward between / and /es/ re-applies the language of the URL.
  addEventListener('popstate', () => window.__setLang?.(location.pathname.startsWith('/es') ? 'es' : 'en', false));
}
function initClock() {
  const el = document.getElementById('clock');
  if (!el) return;
  const fmt = () => {
    const d = new Date();
    // Manual HH:MM (toLocaleTimeString spins up Intl, ~70 ms on a slow phone).
    el.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    el.setAttribute('datetime', d.toISOString());
  };
  fmt();
  setInterval(fmt, 15000);
}

/* ---------------------------------------------- navigation + keys -- */
const sectionIds = ['projects', 'about', 'skills', 'contact'];
function go(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  sfx.quietScroll(); // programmatic smooth scroll: no scroll ticks (section blip still plays)
  el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', '#' + id);
  // Move focus for keyboard/screen-reader users without scrolling twice.
  const h = el.querySelector<HTMLElement>('h2');
  if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}
function initKeys() {
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const n = Number(e.key);
    if (n >= 1 && n <= sectionIds.length) { e.preventDefault(); go(sectionIds[n - 1]); }
  });
  document.querySelectorAll<HTMLAnchorElement>('a[data-ws]').forEach((a) =>
    a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.ws!); }),
  );
}
function initSpy() {
  const links = document.querySelectorAll<HTMLElement>('[data-ws]');
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((l) => l.classList.toggle('is-active', l.dataset.ws === en.target.id));
      });
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sectionIds.forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

/* -------------------------------------------------- project cards -- */
/**
 * Click-to-reveal project cards. The face is a button
 * (`aria-expanded`); Esc or the close control shuts the open panel and
 * returns focus. Open/close sounds come from the SFX system.
 */
function initCards() {
  const cards = document.querySelectorAll<HTMLElement>('.card--product');
  const setOpen = (card: HTMLElement, open: boolean, focusBack = false) => {
    const btn = card.querySelector<HTMLButtonElement>('.card__toggle')!;
    const panel = card.querySelector<HTMLElement>('.card__panel')!;
    if ((btn.getAttribute('aria-expanded') === 'true') === open) return;
    btn.setAttribute('aria-expanded', String(open));
    sfx.play(open ? 'open' : 'close');
    if (open) {
      panel.hidden = false;
      void panel.offsetHeight; // reflow so the transition runs
      card.classList.add('is-open');
    } else {
      card.classList.remove('is-open');
      const end = () => { if (!card.classList.contains('is-open')) panel.hidden = true; };
      if (reduced()) end(); else setTimeout(end, 420);
      if (focusBack) btn.focus();
    }
  };
  cards.forEach((card) => {
    const btn = card.querySelector<HTMLButtonElement>('.card__toggle')!;
    btn.addEventListener('click', () => setOpen(card, btn.getAttribute('aria-expanded') !== 'true'));
    card.querySelector('.card__close')?.addEventListener('click', () => setOpen(card, false, true));
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    cards.forEach((c) => { if (c.classList.contains('is-open')) setOpen(c, false, c.contains(document.activeElement)); });
  });
}

/* ---------------------------------------------------------- music -- */
// Background music, toggled from the status bar. Audible autoplay is blocked by browsers,
// so playback starts from the intro gate's "Enter the Matrix" click (a real user gesture).
// The choice is remembered in localStorage ('music' = 'on' | 'off'): once paused, the gate
// enters silently on later visits (its small secondary link can turn sound back on).
// States (data-state on the toggle): off · pending (play() requested) · playing.
type Music = { start: () => void; wanted: () => boolean; remember: (v: 'on' | 'off') => void; on: () => boolean; duck: (ms: number) => void };
function initMusic(): Music {
  const noop: Music = { start() {}, wanted: () => false, remember() {}, on: () => false, duck() {} };
  const btn = document.getElementById('music-toggle') as HTMLButtonElement | null;
  const audio = document.getElementById('bgm') as HTMLAudioElement | null;
  if (!btn || !audio) return noop;
  const VOLUME = 0.35;
  const KEY = 'music';
  const label = btn.querySelector<HTMLElement>('.music__label')!;
  const tr = (k: string): string => i18nLookup(root.lang, `a11y.${k}`) ?? i18nLookup('en', `a11y.${k}`) ?? k;
  let state: 'off' | 'pending' | 'playing' = 'off';
  let fade = 0;
  let resumeOnShow = false;

  const render = () => {
    btn.dataset.state = state;
    btn.setAttribute('aria-pressed', String(state !== 'off'));
    label.textContent = tr(state === 'off' ? 'musicOff' : 'musicOn');
    btn.title = tr(state === 'off' ? 'musicPlay' : 'musicPause');
  };
  const set = (s: typeof state) => { state = s; render(); };
  const remember = (v: 'on' | 'off') => { try { localStorage.setItem(KEY, v); } catch {} };
  const wanted = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };

  // base = the volume the fades work on; duckK briefly lowers it while a sound effect plays.
  let base = 0, duckK = 1, duckTimer = 0;
  const apply = () => { audio.volume = Math.min(1, Math.max(0, base * duckK)); };
  const duck = (ms: number) => {
    duckK = 0.9; apply();
    clearTimeout(duckTimer);
    duckTimer = window.setTimeout(() => { duckK = 1; apply(); }, ms);
  };
  const ramp = (to: number, ms: number, done?: () => void) => {
    cancelAnimationFrame(fade);
    const from = base, t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      base = from + (to - from) * k; apply();
      if (k < 1) fade = requestAnimationFrame(tick); else done?.();
    };
    fade = requestAnimationFrame(tick);
  };
  // Must be called synchronously inside a click/keydown handler to count as a user gesture.
  const start = () => {
    set('pending');
    cancelAnimationFrame(fade);
    base = 0; apply();
    audio.play().then(
      () => { set('playing'); ramp(VOLUME, 1500); },
      () => set('off'),
    );
  };

  btn.addEventListener('click', () => {
    if (state === 'off') { remember('on'); start(); return; }
    set('off'); remember('off');
    ramp(0, 250, () => audio.pause());
  });

  // Pause while the tab is hidden; pick up again when it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state === 'playing') { resumeOnShow = true; cancelAnimationFrame(fade); audio.pause(); }
    } else if (resumeOnShow) {
      resumeOnShow = false;
      if (state === 'playing') start();
    }
  });
  audio.addEventListener('pause', () => { if (state === 'playing' && !document.hidden) set('off'); });
  document.addEventListener('langchange', render);
  render();
  return { start, wanted, remember, on: () => state !== 'off', duck };
}

/* --------------------------------------------------------------- gate -- */
// Intro overlay: "Enter the Matrix". It is only an overlay: the whole page is in the HTML
// underneath (crawlable), and without JS the gate never shows (html.gating is set by the
// inline script). Shown on every page load, because that click is what lets the music play.
// Enter → music fades in, the gate's rain accelerates and falls off screen while the
// background fades and the hero decodes in (~1.8s). Reduced motion → quick fade.
function initGate(music: Music, sfx: Sfx, onEnter: () => void) {
  const gate = document.getElementById('gate');
  const canvas = document.getElementById('gate-rain') as HTMLCanvasElement | null;
  const enterBtn = document.getElementById('gate-enter') as HTMLButtonElement | null;
  const altBtn = document.getElementById('gate-alt') as HTMLButtonElement | null;
  if (!gate || !canvas || !enterBtn || !root.classList.contains('gating')) { root.classList.remove('gating'); sfx.arm(); onEnter(); return; }

  // Everything behind the overlay is inert until entered (no focus, no clicks, hidden from AT).
  const behind = [...document.body.children].filter((el) => el !== gate && el.tagName !== 'SCRIPT') as HTMLElement[];
  behind.forEach((el) => (el.inert = true));
  gate.hidden = false;
  enterBtn.focus({ preventScroll: true });

  // Secondary link: "enter without sound" (or "with sound" if music was paused last time).
  const altKey = () => (music.wanted() ? 'gate.mute' : 'gate.unmute');
  const syncAlt = () => {
    if (!altBtn) return;
    const k = altKey();
    altBtn.dataset.i18n = k;
    altBtn.textContent = i18nLookup(root.lang, k) ?? altBtn.textContent;
  };
  syncAlt();
  document.addEventListener('langchange', syncAlt);

  /* --- canvas rain built from pre-rendered column strips (cheap: one drawImage per column) --- */
  const ctx = canvas.getContext('2d')!;
  const glyphs = [...(document.getElementById('rain')?.dataset.glyphs || 'ｱｲｳｴｵ01')];
  const mobile = innerWidth < 760;
  const cell = mobile ? 16 : 18;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let w = 0, h = 0;
  type Col = { x: number; y: number; v: number; strip: HTMLCanvasElement; a: number };
  let cols: Col[] = [];
  let strips: HTMLCanvasElement[] = [];
  const makeStrip = (len: number) => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(cell * dpr); c.height = Math.ceil(len * cell * dpr);
    const g = c.getContext('2d')!;
    g.scale(dpr, dpr);
    g.font = `${cell - 3}px DotGothic16, "MS Gothic", "Noto Sans JP", monospace`;
    g.textBaseline = 'top'; g.textAlign = 'center';
    for (let i = 0; i < len; i++) {
      const head = i === len - 1;
      const k = (i + 1) / len; // brighter towards the head (bottom)
      g.fillStyle = head ? '#e8fff4' : `rgba(0, ${180 + ((k * 75) | 0)}, ${110 + ((k * 46) | 0)}, ${0.15 + k * 0.85})`;
      g.fillText(glyphs[(Math.random() * glyphs.length) | 0], cell / 2, i * cell);
    }
    return c;
  };
  // Strips are rendered a few up front and the rest one per frame, so no single task is long.
  const STRIPS = 14;
  const addStrip = () => { const i = strips.length; strips.push(makeStrip(8 + ((i * 7) % 22))); };
  const pick = () => strips[(Math.random() * strips.length) | 0];
  const resize = () => {
    w = innerWidth; h = innerHeight;
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    while (strips.length < 3) addStrip();
    const n = Math.ceil(w / cell);
    cols = Array.from({ length: n }, (_, i) => {
      const strip = pick();
      return { x: i * cell, y: Math.random() * (h + strip.height / dpr) - strip.height / dpr, v: 40 + Math.random() * 90, strip, a: 0.35 + Math.random() * 0.65 };
    });
  };
  let raf = 0, last = performance.now(), mode: 'idle' | 'fall' = 'idle', fallT0 = 0;
  const draw = (t: number) => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (mode === 'idle' && strips.length < STRIPS) addStrip();
    ctx.clearRect(0, 0, w, h);
    const fallK = mode === 'fall' ? (t - fallT0) / 1000 : 0;
    for (const c of cols) {
      const sh = c.strip.height / dpr;
      if (mode === 'fall') c.v += 2600 * dt; // gravity: everything drops off the bottom
      c.y += c.v * dt;
      if (mode === 'idle' && c.y > h) { c.strip = pick(); c.y = -c.strip.height / dpr - Math.random() * h * 0.5; c.v = 40 + Math.random() * 90; }
      if (c.y > h || c.y + sh < 0) continue;
      ctx.globalAlpha = c.a;
      ctx.drawImage(c.strip, c.x, c.y, cell, sh);
    }
    ctx.globalAlpha = 1;
    if (mode === 'fall' && fallK > 1.6) return; // all gone
    raf = requestAnimationFrame(draw);
  };
  const reducedNow = reduced();
  resize();
  if (reducedNow) { cols.forEach((c) => (c.y = Math.random() * h - 40)); draw(performance.now()); cancelAnimationFrame(raf); }
  else raf = requestAnimationFrame(draw);
  const fontReady = document.fonts?.check(`16px DotGothic16`, 'ｱ');
  if (!fontReady) document.fonts?.load(`16px DotGothic16`, 'ｱ').then(() => { strips = []; resize(); if (reducedNow) { cols.forEach((c) => (c.y = Math.random() * h - 40)); draw(performance.now()); cancelAnimationFrame(raf); } }).catch(() => {});
  const onResize = () => { if (mode === 'idle') resize(); };
  addEventListener('resize', onResize);

  let entered = false;
  const enter = (withSound: boolean) => {
    if (entered) return;
    entered = true;
    if (withSound) music.start(); // inside the click handler → counts as a user gesture
    sfx.arm(withSound); // AudioContext created + resumed here, inside the click (only if sound is on)
    if (withSound) sfx.play('startup', { force: true });
    removeEventListener('resize', onResize);
    behind.forEach((el) => (el.inert = false));
    gate.classList.add('is-leaving');
    root.classList.remove('gating');
    root.classList.add('entering');
    if (!reducedNow) { mode = 'fall'; fallT0 = performance.now(); }
    // Page materializes while the rain falls away.
    setTimeout(onEnter, reducedNow ? 0 : 320);
    setTimeout(() => {
      cancelAnimationFrame(raf);
      gate.hidden = true;
      root.classList.remove('entering');
      // Move focus to the page, without jumping (skip link stays first in tab order).
      document.getElementById('main')?.setAttribute('tabindex', '-1');
      document.getElementById('main')?.focus({ preventScroll: true });
    }, reducedNow ? 260 : 1900);
  };
  enterBtn.addEventListener('click', () => enter(music.wanted()));
  // Pressing the button (a user gesture, so audio may start) gives a deep power-up hum, when
  // entering with sound. A pre-click hover can't make sound: browsers block audio until then.
  // (Mouse/pen only: on touch, pointerdown isn't a user gesture for audio, so a context made there
  // would start suspended; touch gets the startup sound on the tap itself.)
  enterBtn.addEventListener('pointerdown', (e) => { if (!entered && e.pointerType !== 'touch' && music.wanted()) { sfx.arm(true); sfx.play('hum', { force: true }); } });
  altBtn?.addEventListener('click', () => {
    const sound = !music.wanted();
    music.remember(sound ? 'on' : 'off');
    enter(sound);
  });
}

/* ------------------------------------------------------- carousel -- */
/**
 * Scroll-snap carousel chrome and its Matrix transition. Runs once per `[data-carousel]`. Controls hide when every
 * card fits (`is-static`). The position readout uses an en dash when more
 * than one card is in view ("3–4/4"); that is existing on-screen copy.
 */
function initCarousel() {
  document.querySelectorAll<HTMLElement>('[data-carousel]').forEach((root) => {
    const track = root.querySelector<HTMLElement>('[data-track]')!;
    const cards = [...track.children] as HTMLElement[];
    const prev = root.querySelector<HTMLButtonElement>('[data-prev]')!;
    const next = root.querySelector<HTMLButtonElement>('[data-next]')!;
    const pos = root.querySelector<HTMLElement>('[data-pos]')!;
    const dots = [...root.querySelectorAll<HTMLButtonElement>('[data-dot]')];
    root.classList.toggle('many', cards.length > 4);
    const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth);
    const scrollToIndex = (i: number) => {
      const c = cards[Math.max(0, Math.min(cards.length - 1, i))];
      track.scrollTo({ left: c.offsetLeft - cards[0].offsetLeft, behavior: reduced() ? 'auto' : 'smooth' });
    };
    const first = () => Math.round(track.scrollLeft / Math.max(1, step()));
    // Matrix transition: decode (scramble, then resolve) the project names that scroll into view.
    const glyphs = '01ABCDEF#$%&*+=<>/?';
    const decode = (card: HTMLElement) => {
      const el = card.querySelector<HTMLElement>('.card__name');
      const node = el && [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
      if (!node || !node.textContent) return;
      const final = node.textContent;
      const t0 = performance.now();
      const dur = 520;
      const tick = () => {
        const p = Math.min(1, (performance.now() - t0) / dur);
        node.textContent = [...final].map((ch, i) => (ch === ' ' || p >= 0.25 + (i / final.length) * 0.75 ? ch : glyphs[(Math.random() * glyphs.length) | 0])).join('');
        if (p < 1) requestAnimationFrame(tick); else node.textContent = final;
      };
      tick();
    };
    let lastRange: [number, number] | null = null;
    let fxOff = 0;
    const effect = (f: number, l: number) => {
      const max = track.scrollWidth - track.clientWidth;
      if (reduced() || max <= 2) { root.classList.remove('is-fx'); return; }
      const base = cards[0].offsetLeft;
      const snaps = cards.map((c) => Math.min(max, c.offsetLeft - base));
      const near = snaps.reduce((a, b) => (Math.abs(b - track.scrollLeft) < Math.abs(a - track.scrollLeft) ? b : a));
      const ph = Math.max(-0.5, Math.min(0.5, (track.scrollLeft - near) / Math.max(1, step())));
      const amt = Math.min(1, Math.abs(ph) * 2);
      root.style.setProperty('--ph', ph.toFixed(3));
      root.style.setProperty('--amt', amt.toFixed(3));
      if (amt > 0.002) root.classList.add('is-fx');
      clearTimeout(fxOff);
      fxOff = window.setTimeout(() => { root.classList.remove('is-fx'); root.style.setProperty('--amt', '0'); }, 140);
      if (lastRange && (f !== lastRange[0] || l !== lastRange[1])) {
        for (let i = f; i < l; i++) if (i < lastRange[0] || i >= lastRange[1]) decode(cards[i]);
      }
      lastRange = [f, l];
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const fits = max <= 2;
      const perView = Math.max(1, Math.round((track.clientWidth + 1) / Math.max(1, step())));
      const f = fits ? 0 : Math.min(first(), cards.length - 1);
      const l = Math.min(cards.length, f + perView);
      root.classList.toggle('is-static', fits);
      root.classList.toggle('can-prev', !fits && track.scrollLeft > 2);
      root.classList.toggle('can-next', !fits && track.scrollLeft < max - 2);
      prev.disabled = fits || track.scrollLeft <= 2;
      next.disabled = fits || track.scrollLeft >= max - 2;
      effect(f, l);
      pos.textContent = l - f > 1 ? `${f + 1}–${l}/${cards.length}` : `${f + 1}/${cards.length}`;
      dots.forEach((d, i) => { const on = i >= f && i < l; d.classList.toggle('is-on', on); d.setAttribute('aria-current', on ? 'true' : 'false'); });
    };
    prev.addEventListener('click', () => scrollToIndex(first() - 1));
    next.addEventListener('click', () => scrollToIndex(first() + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => scrollToIndex(i)));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); scrollToIndex(e.key === 'Home' ? 0 : cards.length - 1); return; }
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      scrollToIndex(first() + (e.key === 'ArrowRight' ? 1 : -1));
    });
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    new ResizeObserver(update).observe(track);
    // Dot labels follow the language switch.
    const label = (lang: string) => dots.forEach((d, i) => {
      const name = cards[i]?.querySelector('.card__name')?.textContent?.trim() || '';
      const goKey = (root.dataset.goKey ?? 'projects.goTo').split('.');
      const dict = window.__i18n?.[lang] as Record<string, Record<string, string>> | undefined;
      const go = dict?.[goKey[0]]?.[goKey[1]] ?? 'Go to';
      d.setAttribute('aria-label', `${go} ${i + 1}: ${name}`);
    });
    document.addEventListener('langchange', (e) => label((e as CustomEvent).detail));
    label(root.ownerDocument.documentElement.lang);
    update();
  });
}

/* ------------------------------------------------- contact form -- */
/**
 * Intake form: validates in the browser, posts JSON to /api/contact (which emails Rafael
 * server-side) and shows a sending / sent / error state. Texts come from the dictionary
 * (contact.form.*), so they follow the language switch.
 */
function initContactForm() {
  const form = document.getElementById('contact-form') as HTMLFormElement | null;
  if (!form) return;
  const send = form.querySelector<HTMLButtonElement>('.cform__send')!;
  const label = form.querySelector<HTMLElement>('.cform__send-label')!;
  const sent = document.getElementById('cform-sent')!;
  const failed = document.getElementById('cform-error')!;
  const required = ['name', 'email', 'message'] as const;
  const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement | HTMLTextAreaElement;
  const flag = (n: string, bad: boolean) => {
    field(n).setAttribute('aria-invalid', String(bad));
    document.getElementById('err-' + n)!.hidden = !bad;
  };
  const setLabel = (key: string) => {
    label.dataset.i18n = key;
    label.textContent = i18nLookup(root.dataset.lang || root.lang, key) ?? label.textContent;
  };
  required.forEach((n) => field(n).addEventListener('input', () => { if (field(n).getAttribute('aria-invalid') === 'true') flag(n, false); }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    sent.hidden = true; failed.hidden = true;
    let firstBad: HTMLElement | null = null;
    for (const n of required) {
      const v = field(n).value.trim();
      const bad = n === 'email' ? !emailOk(v) : !v;
      flag(n, bad);
      if (bad && !firstBad) firstBad = field(n);
    }
    if (firstBad) { firstBad.focus(); return; }
    send.disabled = true; form.setAttribute('aria-busy', 'true'); setLabel('contact.form.sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: field('name').value.trim(),
          email: field('email').value.trim(),
          company: field('company').value.trim(),
          message: field('message').value.trim(),
          website: field('website').value,
          lang: root.dataset.lang || root.lang,
        }),
      });
      if (!res.ok) throw new Error('send failed');
      form.reset();
      sent.hidden = false;
    } catch {
      failed.hidden = false;
    } finally {
      send.disabled = false; form.removeAttribute('aria-busy'); setLabel('contact.form.send');
    }
  });
}

/* --------------------------------------------------------- reveal -- */
function initReveal() {
  const els = document.querySelectorAll<HTMLElement>('.reveal');
  if (reduced() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }),
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );
  els.forEach((e) => io.observe(e));
}

/* ----------------------------------------------------------- init -- */
// Critical first (language, gate, music); the rest runs in later tasks so no single
// task blocks the main thread for long on slow phones.
initLang();
const music = initMusic();
const sfx = initSfx({ enabled: music.on, duck: music.duck });
initGate(music, sfx, () => { startRain(); runHeroIntro(); });
const later = [initClock, initKeys, initSpy, initCards, initCarousel, initContactForm, () => initSpoon(reduced), initReveal, () => initRabbit(sfx, reduceMQ), () => initFight(reduceMQ), () => initTrinity(reduceMQ)];
const runLater = () => { const fn = later.shift(); if (!fn) return; fn(); setTimeout(runLater, 0); };
setTimeout(runLater, 0);
export {};
