/** "Follow the white rabbit": the pixel rabbit in the footer lane (markup: Rabbit.astro).
 *  - Hops left → right slowly (one crossing takes 18-25 s), stops now and then to sit and twitch
 *    its ears/nose, runs off the right edge and comes back after a short random pause.
 *  - Leaves a faint trail of green glyphs where it lands.
 *  - Only animates while the footer lane is on screen (IntersectionObserver); rAF also stops in
 *    background tabs. Under prefers-reduced-motion it just sits there and rarely twitches an ear.
 *  - Easter egg: hover it (mouse) or tap it and it dashes off with a tiny "hop" sound (SFX system,
 *    so only when sound is on) and "follow the white rabbit." / "sigue al conejo blanco." shows briefly.
 * Decorative only: the lane is aria-hidden and nothing in it can take focus. */
import type { Sfx } from './sfx';

type Frame = 'sit' | 'sitEar' | 'sitNose' | 'run1' | 'run2' | 'run3' | 'run4';
type Mode = 'run' | 'sit' | 'dash' | 'away' | 'still';
const RUN: Frame[] = ['run1', 'run2', 'run3', 'run4'];
const HOP = [0, -1.5, -2.5, -1]; // vertical offset per run frame, in sprite pixels
const GLYPHS = '01アイウエオカキクケコサシスセソ';

export function initRabbit(sfx: Sfx, reducedMQ: MediaQueryList) {
  const lane = document.querySelector<HTMLElement>('.foot__lane');
  const el = lane?.querySelector<HTMLElement>('.rabbit');
  const say = lane?.querySelector<HTMLElement>('.rabbit__say');
  if (!lane || !el || !say) return;
  const R = Math.random;
  let w = 0, rw = 32, px = 2; // lane width, rabbit width, size of one sprite pixel
  let x = 0, speed = 0, mode: Mode = 'away', until = 0, nextPause = 0;
  let fi = 0, frameAt = 0, twitchAt = 0, twitchEnd = 0, sayTimer = 0, lastSay = -1e9;
  let visible = false, raf = 0, last = 0;

  const measure = () => { w = lane.clientWidth; rw = el.offsetWidth || 32; px = rw / 16; };
  const setF = (f: Frame) => { if (el.dataset.f !== f) el.dataset.f = f; };
  const setMode = (m: Mode) => { mode = m; el.dataset.mode = m; };
  const place = (y = 0) => { el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; };

  const startRun = (now: number) => {
    measure();
    x = -rw - 6;
    speed = (w + rw * 2) / (18 + R() * 7);
    nextPause = now + 3000 + R() * 5000;
    fi = 0; frameAt = now;
    setMode('run'); setF('run1'); place();
  };
  const sit = (now: number) => {
    setMode('sit'); setF('sit'); place();
    until = now + 1600 + R() * 2200;
    twitchAt = now + 300 + R() * 600; twitchEnd = 0;
  };
  const twitch = (now: number, f: Frame = R() < 0.5 ? 'sitEar' : 'sitNose') => { setF(f); twitchEnd = now + 170 + R() * 90; };
  const glyph = () => {
    if (lane.childElementCount > 14) return;
    const g = document.createElement('span');
    g.className = 'rabbit__glyph';
    g.textContent = GLYPHS[(R() * GLYPHS.length) | 0];
    g.style.left = `${(x + rw * 0.18).toFixed(0)}px`;
    g.addEventListener('animationend', () => g.remove());
    lane.appendChild(g);
  };

  const tick = (now: number) => {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (mode === 'run' || mode === 'dash') {
      const step = mode === 'dash' ? 55 : 125;
      if (now - frameAt >= step) {
        frameAt = now;
        fi = (fi + 1) % RUN.length;
        setF(RUN[fi]);
        if (fi === 0 && mode === 'run' && R() < 0.65) glyph(); // landed
      }
      x += speed * dt;
      place(HOP[fi] * px);
      if (x > w + 6) { setMode('away'); setF('sit'); until = now + 1500 + R() * 4500; }
      else if (mode === 'run' && now > nextPause && x > w * 0.08 && x < w * 0.85 - rw) sit(now);
    } else if (mode === 'sit') {
      if (twitchEnd && now > twitchEnd) { setF('sit'); twitchEnd = 0; twitchAt = now + 350 + R() * 900; }
      else if (!twitchEnd && now > twitchAt) twitch(now);
      if (now > until) { setMode('run'); fi = 0; frameAt = now; nextPause = now + 4000 + R() * 6000; }
    } else if (mode === 'away') {
      if (now > until) startRun(now);
    }
    raf = requestAnimationFrame(tick);
  };
  const resume = () => { if (!raf && visible && mode !== 'still') { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

  // Reduced motion: sits still (left part of the lane), an ear flick every 7-12 s while on screen.
  let stillTimer = 0;
  const stillLoop = () => {
    clearTimeout(stillTimer);
    stillTimer = window.setTimeout(() => {
      if (mode !== 'still') return;
      if (visible) { setF('sitEar'); setTimeout(() => mode === 'still' && setF('sit'), 260); }
      stillLoop();
    }, 7000 + R() * 5000);
  };
  const applyMotion = () => {
    measure();
    if (reducedMQ.matches) {
      stop(); setMode('still'); setF('sit');
      x = Math.max(8, Math.min(w * 0.08, w - rw - 8)); place();
      lane.querySelectorAll('.rabbit__glyph').forEach((g) => g.remove());
      stillLoop();
    } else {
      clearTimeout(stillTimer);
      // first appearance: already part-way across, so there is something to see right away
      startRun(performance.now());
      x = w * (0.1 + R() * 0.3); place();
      resume();
    }
  };

  const showSay = () => {
    const now = performance.now();
    if (now - lastSay < 5000) return;
    lastSay = now;
    const sw = say.offsetWidth;
    let sx = x + rw + 10;
    if (sx + sw > w - 6) sx = x - sw - 10;
    sx = Math.max(6, Math.min(sx, w - sw - 6));
    say.style.setProperty('--sx', `${sx.toFixed(0)}px`);
    lane.classList.add('is-saying');
    clearTimeout(sayTimer);
    sayTimer = window.setTimeout(() => lane.classList.remove('is-saying'), 2600);
  };
  const startle = (e: Event) => {
    if (e.type === 'pointerenter' && (e as PointerEvent).pointerType !== 'mouse') return;
    if (mode === 'dash' || mode === 'away') return;
    showSay();
    if (mode === 'still') { twitch(performance.now(), 'sitEar'); setTimeout(() => mode === 'still' && setF('sit'), 260); return; }
    sfx.play('hop'); // no-op while sound is off
    speed = Math.max(speed * 10, 650);
    setMode('dash'); frameAt = 0;
    resume();
  };
  el.addEventListener('pointerenter', startle);
  el.addEventListener('click', startle);

  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) resume(); else stop();
  }, { rootMargin: '40px 0px' }).observe(lane);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(lane);
  reducedMQ.addEventListener?.('change', applyMotion);
  applyMotion();
}
