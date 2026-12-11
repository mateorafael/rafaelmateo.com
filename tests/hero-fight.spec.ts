import { test, expect, type Page } from '@playwright/test';
import { enterGate } from './helpers';

/** Hero rooftop fight (HeroFight.astro / fight.ts): two pixel fighters on the hero window tops. */

async function sample(p: Page, ms: number) {
  return p.evaluate((dur) => new Promise<unknown[]>((done) => {
    const out: unknown[] = [];
    const root = document.querySelector('.hfight')!;
    const [r, a] = [...root.querySelectorAll<HTMLElement>('.hfight__f')];
    const t0 = performance.now();
    const R = (e: Element) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
    const tick = () => {
      out.push({ t: (root as HTMLElement).dataset.t, r: { ...R(r), f: r.dataset.f, air: r.dataset.air }, a: { ...R(a), f: a.dataset.f, air: a.dataset.air },
        term: R(document.querySelector('.hero__term')!), photo: R(document.querySelector('.portrait')!), hero: R(document.querySelector('.hero')!), vw: innerWidth });
      if (performance.now() - t0 < dur) requestAnimationFrame(tick); else done(out);
    };
    tick();
  }), ms) as Promise<{ t: string; r: Box & { f: string; air: string }; a: Box & { f: string; air: string }; term: Box; photo: Box; hero: Box; vw: number }[]>;
}
type Box = { l: number; r: number; t: number; b: number };
const noOverflow = (p: Page) => p.evaluate(() => { const se = document.scrollingElement!; const x0 = se.scrollLeft; se.scrollLeft = 80; const moved = se.scrollLeft !== 0; se.scrollLeft = x0; return !moved; });

for (const [tag, vp, mobile] of [
  ['desktop 1440', { width: 1440, height: 900 }, false],
  ['desktop 1024', { width: 1024, height: 768 }, false],
  ['desktop 1920', { width: 1920, height: 1080 }, false],
  ['mobile 390', { width: 390, height: 844 }, true],
] as const) {
  test('hero fight ' + tag + ': on the window tops, left -> gap -> right -> back, decorative', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile });
    await ctx.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!(e as PerformanceEntry & { hadRecentInput?: boolean }).hadRecentInput) window.__cls! += (e as PerformanceEntry & { value: number }).value; })).observe({ type: 'layout-shift', buffered: true });
    });
    const p = await ctx.newPage();
    const errs: string[] = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(baseURL!);
    await enterGate(p, mobile);
    await p.waitForTimeout(400);
    await p.evaluate(() => { window.__cls = 0; });

    const a11y = await p.evaluate(() => {
      const f = document.querySelector('.hfight')!;
      return { hidden: f.getAttribute('aria-hidden'), focusables: f.querySelectorAll('a,button,input,[tabindex]').length, pe: getComputedStyle(f).pointerEvents, ready: f.classList.contains('is-ready') };
    });
    expect(a11y, JSON.stringify(a11y)).toEqual({ hidden: 'true', focusables: 0, pe: 'none', ready: true });

    const s = await sample(p, 10600);
    expect(s.length).toBeGreaterThan(200);
    const zones: string[] = [];
    for (const x of s) {
      const stacked = x.photo.t >= x.term.b - 1;
      const mid = (x.term.l + x.term.r) / 2;
      for (const [who, b] of [['r', x.r], ['a', x.a]] as const) {
        const c = (b.l + b.r) / 2;
        const label = who + ' ' + b.f + ' @' + x.t + ' ' + JSON.stringify(b);
        // never inside a window, never clipped by the hero top, never off screen sideways
        for (const w of stacked ? [x.term] : [x.term, x.photo]) if (b.r > w.l + 2 && b.l < w.r - 2) expect(b.b, 'overlaps window: ' + label).toBeLessThanOrEqual(w.t + 1);
        expect(b.t, 'clipped at hero top: ' + label).toBeGreaterThanOrEqual(x.hero.t - 1);
        expect(b.l >= -1 && b.r <= x.vw + 1, 'off screen: ' + label).toBe(true);
        // feet on a window top border while grounded
        if (b.air === '0') {
          const on = (w: Box) => Math.abs(b.b - w.t) <= 1.5 && c >= w.l - 1 && c <= w.r + 1;
          expect(on(x.term) || (!stacked && on(x.photo)), 'not standing on a window top: ' + label + ' term ' + JSON.stringify(x.term) + ' photo ' + JSON.stringify(x.photo)).toBe(true);
        }
      }
      const c = (x.r.l + x.r.r) / 2;
      const z = stacked ? (c < mid - 12 ? 'L' : c > mid + 12 ? 'R' : 'G') : c <= x.term.r ? 'L' : c >= x.photo.l ? 'R' : 'G';
      if (zones[zones.length - 1] !== z) zones.push(z);
    }
    const seq = zones.join('');
    expect(seq, 'runner path ' + seq).toMatch(/L+G+R+G+L/);

    expect(await noOverflow(p)).toBe(true);
    expect(await p.evaluate(() => window.__cls!), 'CLS').toBeLessThan(0.01);
    expect(errs).toEqual([]);
    await ctx.close();
  });
}

for (const [tag, vp, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, true]] as const) {
  test('hero fight reduced motion ' + tag + ': static standoff', async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(baseURL!);
    await enterGate(p, mobile);
    const a = await sample(p, 50);
    await p.waitForTimeout(1200);
    const b = await sample(p, 50);
    const x = b[b.length - 1];
    expect(x.t).toBe('still');
    expect([x.r.f, x.a.f]).toEqual(['idle', 'idle']);
    expect(Math.abs(x.r.l - a[0].r.l) + Math.abs(x.a.l - a[0].a.l) + Math.abs(x.r.t - a[0].r.t)).toBeLessThan(0.5);
    expect(Math.abs(x.r.b - x.term.t)).toBeLessThanOrEqual(1.5);
    expect(Math.abs(x.a.b - (mobile ? x.term.t : x.photo.t))).toBeLessThanOrEqual(1.5);
    expect(x.r.r).toBeLessThan(x.a.l); // facing off, runner on the left
    await ctx.close();
  });
}
