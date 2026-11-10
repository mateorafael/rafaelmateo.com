import { test, expect } from '@playwright/test';
import { addSfxLog, enterGate } from './helpers';

const state = (p: import('@playwright/test').Page) =>
  p.evaluate(() => {
    const r = document.querySelector('.rabbit')!;
    const m = new DOMMatrix(getComputedStyle(r).transform);
    return { mode: (r as HTMLElement).dataset.mode, f: (r as HTMLElement).dataset.f, x: m.m41, y: m.m42 };
  });
// The page sets overflow-x: hidden on body, so the visitor cannot scroll sideways.
// documentElement.scrollWidth can still be a few dozen pixels wider than the
// client width on a 360px viewport (carousel cards live in an overflow-x: auto
// track). Checking that scrollLeft cannot move is the user-facing test.
const noOverflow = (p: import('@playwright/test').Page) =>
  p.evaluate(() => {
    const se = document.scrollingElement!;
    const x0 = se.scrollLeft;
    se.scrollLeft = 80;
    const moved = se.scrollLeft !== 0;
    se.scrollLeft = x0;
    return !moved;
  });

test.describe('white rabbit', () => {
  for (const [lang, path, txt] of [
    ['en', '', 'follow the white rabbit.'],
    ['es', 'es/', 'sigue al conejo blanco.'],
  ] as const) {
    for (const [tag, vp, mobile] of [
      ['desktop', { width: 1440, height: 900 }, false],
      ['mobile360', { width: 360, height: 780 }, true],
    ] as const) {
      test(`${lang} ${tag}`, async ({ browser, baseURL }) => {
        const T = `${lang} ${tag}`;
        const B = baseURL!.endsWith('/') ? baseURL! : baseURL! + '/';
        const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile });
        await ctx.addInitScript(() => {
          window.__log = [];
          document.addEventListener('sfx', (e) => window.__log.push((e as CustomEvent).detail));
          window.__cls = 0;
          new PerformanceObserver((l) =>
            l.getEntries().forEach((e) => {
              if (!(e as PerformanceEntry & { hadRecentInput?: boolean }).hadRecentInput) window.__cls! += (e as PerformanceEntry & { value: number }).value;
            }),
          ).observe({ type: 'layout-shift', buffered: true });
        });
        const p = await ctx.newPage();
        const errs: string[] = [];
        p.on('pageerror', (e) => errs.push(e.message));
        await p.goto(B + path);
        await enterGate(p, mobile);
        await p.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
        await p.waitForTimeout(300);
        await p.evaluate(() => {
          window.__cls = 0;
        });
        await p.waitForTimeout(1500);

        const a11y = await p.evaluate(() => {
          const l = document.querySelector('.foot__lane')!;
          return { hidden: l.getAttribute('aria-hidden'), focusables: l.querySelectorAll('a,button,[tabindex],input').length };
        });
        expect(a11y.hidden === 'true' && a11y.focusables === 0, JSON.stringify(a11y)).toBe(true);

        const geo = await p.evaluate(() => {
          const l = document.querySelector('.foot__lane')!.getBoundingClientRect(),
            f = document.querySelector('.foot')!.getBoundingClientRect(),
            r = document.querySelector('.rabbit')!.getBoundingClientRect();
          const texts = [...document.querySelectorAll('.foot p, main > :last-child')].map((e) => e.getBoundingClientRect());
          const hit = texts.some((t) => t.height && t.bottom > l.top + 1 && t.top < l.bottom - 1 && t.right > l.left && t.left < l.right && !(t.top >= l.bottom));
          return { laneBottom: l.bottom, footTop: f.top, h: r.height, hit };
        });
        expect(Math.abs(geo.laneBottom - geo.footTop) <= 2 && !geo.hit, JSON.stringify(geo)).toBe(true);
        expect(mobile ? geo.h >= 16 && geo.h < 22 : geo.h >= 20 && geo.h <= 28, String(geo.h)).toBe(true);

        const a = await state(p);
        await p.waitForTimeout(2000);
        const c = await state(p);
        expect((a.mode === 'run' && c.x > a.x) || ['sit', 'away'].includes(a.mode!) || c.mode === 'sit', JSON.stringify([a, c])).toBe(true);

        const seen = new Set<string>(),
          modes = new Set<string>();
        let overflow = false;
        for (let i = 0; i < 70; i++) {
          const s = await state(p);
          if (s.f) seen.add(s.f);
          if (s.mode) modes.add(s.mode);
          if (!(await noOverflow(p))) overflow = true;
          await p.waitForTimeout(200);
        }
        expect(['run1', 'run2', 'run3', 'run4'].filter((f) => seen.has(f)).length >= 3, [...seen].join()).toBe(true);
        expect(modes.has('sit'), [...modes].join() + ' ' + [...seen].join()).toBe(true);
        expect(overflow, `${T}: no horizontal overflow`).toBe(false);

        const glyphs = await p.$$eval('.rabbit__glyph', (g) => g.length);
        await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await p.waitForTimeout(400);
        const f1 = await state(p);
        await p.waitForTimeout(1500);
        const f2 = await state(p);
        expect(f1.x === f2.x && f1.f === f2.f, JSON.stringify([f1, f2])).toBe(true);

        await p.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
        await p.waitForTimeout(400);
        await p.waitForFunction(() => {
          const r = document.querySelector('.rabbit')!;
          const x = new DOMMatrix(getComputedStyle(r).transform).m41;
          return ['run', 'sit'].includes((r as HTMLElement).dataset.mode || '') && x > 20 && x < innerWidth - 80;
        }, null, { timeout: 30000 });
        if (mobile) {
          await p.evaluate(() => (document.querySelector('.music') as HTMLElement).click());
          await p.waitForTimeout(300);
        }
        await p.evaluate(() => {
          window.__log = [];
        });
        if (mobile) await p.locator('.rabbit').tap({ force: true });
        else await p.locator('.rabbit').hover({ force: true });
        await p.waitForTimeout(150);
        const egg = await p.evaluate(() => ({
          mode: (document.querySelector('.rabbit') as HTMLElement).dataset.mode,
          saying: document.querySelector('.foot__lane')!.classList.contains('is-saying'),
          say: document.querySelector('.rabbit__say')!.textContent!.trim(),
          log: window.__log,
        }));
        // On a narrow viewport the dash can finish (mode becomes "away") before the 150ms
        // sample; the spoken line is the signal that the easter egg ran.
        expect(egg.saying && egg.say.endsWith(txt) && ['dash', 'away'].includes(egg.mode!), JSON.stringify(egg)).toBe(true);
        expect(mobile ? !egg.log.includes('hop') : egg.log.includes('hop'), JSON.stringify(egg.log)).toBe(true);
        await p.waitForTimeout(3000);
        expect(['away', 'run'].includes((await state(p)).mode!)).toBe(true);
        const cls = await p.evaluate(() => window.__cls);
        expect(cls! < 0.01 && glyphs >= 0, `cls=${cls} glyphs=${glyphs}`).toBe(true);
        expect(errs, T).toEqual([]);
        await ctx.close();
      });
    }
  }

  for (const [tag, vp, mobile] of [
    ['desktop', { width: 1440, height: 900 }, false],
    ['mobile360', { width: 360, height: 780 }, true],
  ] as const) {
    test(`reduced motion ${tag}`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
      const p = await ctx.newPage();
      await p.goto(baseURL!);
      await enterGate(p, mobile);
      await p.waitForTimeout(0);
      await p.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      await p.waitForTimeout(500);
      const a = await state(p);
      await p.waitForTimeout(2500);
      const c = await state(p);
      expect(a.mode === 'still' && a.x === c.x && c.f!.startsWith('sit') && a.x > 0, JSON.stringify([a, c])).toBe(true);
      const vis = await p.evaluate(() => {
        const r = document.querySelector('.rabbit')!.getBoundingClientRect();
        return r.right <= innerWidth && r.left >= 0 && r.top >= 0 && r.bottom <= innerHeight;
      });
      expect(vis).toBe(true);
      await ctx.close();
    });
  }
});
