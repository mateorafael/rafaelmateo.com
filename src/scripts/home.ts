/**
 * Home page behaviour (bundled by Astro, runs after parse):
 *  - Matrix rain canvas (hand-rolled, throttled, pauses when hidden / reduced motion)
 *  - Boot sequence (once per session, skippable)
 *  - Hero name decode/scramble
 *  - Language toggle, clock, keyboard shortcuts 1–4, active-workspace tracking
 *  - DoctoresRD-style expandable project cards (aria-expanded, Esc to close)
 *  - Reveal-on-scroll for panels
 */
declare global {
  interface Window { __setLang?: (lang: string) => void; __i18n?: any }
}

const root = document.documentElement;
const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => reduceMQ.matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------------------------------------------------------------- rain -- */
function startRain() {
  const canvas = document.getElementById('rain') as HTMLCanvasElement | null;
  if (!canvas) return;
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

/* --------------------------------------------------------------- boot -- */
function boot(done: () => void) {
  const el = document.getElementById('boot');
  if (!el || !root.classList.contains('booting')) return done();
  el.hidden = false;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    try { sessionStorage.setItem('booted', '1'); } catch {}
    el.classList.add('is-out');
    root.classList.remove('booting');
    setTimeout(() => { el.hidden = true; }, 260);
    removeEventListener('keydown', finish);
    removeEventListener('pointerdown', finish);
    done();
  };
  addEventListener('keydown', finish, { once: true });
  addEventListener('pointerdown', finish, { once: true });
  setTimeout(finish, 1250);
}

/* ---------------------------------------------------- lang + clock -- */
function initLang() {
  document.querySelectorAll<HTMLButtonElement>('.lang__btn').forEach((b) =>
    b.addEventListener('click', () => window.__setLang?.(b.dataset.lang || 'en')),
  );
}
function initClock() {
  const el = document.getElementById('clock');
  if (!el) return;
  const fmt = () => {
    const d = new Date();
    el.textContent = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    el.setAttribute('datetime', d.toISOString());
  };
  fmt();
  setInterval(fmt, 15000);
}

/* ---------------------------------------------- navigation + keys -- */
const sectionIds = ['about', 'skills', 'projects', 'contact'];
function go(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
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
    if (n >= 1 && n <= 4) { e.preventDefault(); go(sectionIds[n - 1]); }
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
function initCards() {
  const cards = document.querySelectorAll<HTMLElement>('.card--product');
  const setOpen = (card: HTMLElement, open: boolean, focusBack = false) => {
    const btn = card.querySelector<HTMLButtonElement>('.card__toggle')!;
    const panel = card.querySelector<HTMLElement>('.card__panel')!;
    if ((btn.getAttribute('aria-expanded') === 'true') === open) return;
    btn.setAttribute('aria-expanded', String(open));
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

/* ------------------------------------------------------- carousel -- */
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
      pos.textContent = l - f > 1 ? `${f + 1}–${l}/${cards.length}` : `${f + 1}/${cards.length}`;
      dots.forEach((d, i) => { const on = i >= f && i < l; d.classList.toggle('is-on', on); d.setAttribute('aria-current', on ? 'true' : 'false'); });
    };
    prev.addEventListener('click', () => scrollToIndex(first() - 1));
    next.addEventListener('click', () => scrollToIndex(first() + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => scrollToIndex(i)));
    track.addEventListener('keydown', (e) => {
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
      d.setAttribute('aria-label', `${window.__i18n?.[lang]?.projects?.goTo ?? 'Go to project'} ${i + 1}: ${name}`);
    });
    document.addEventListener('langchange', (e) => label((e as CustomEvent).detail));
    label(root.ownerDocument.documentElement.lang);
    update();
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
initLang();
initClock();
initKeys();
initSpy();
initCards();
initCarousel();
initReveal();
startRain();
boot(runHeroIntro);
export {};
