import { test, expect, type Page } from '@playwright/test';
import { enterGate } from './helpers';

const state = (p: Page) =>
  p.evaluate(() => {
    const t = document.querySelector('.trin') as HTMLElement;
    const m = new DOMMatrix(getComputedStyle(t).transform);
    return { mode: t.dataset.mode, f: t.dataset.f, x: m.m41 };
  });

const goAbout = async (p: Page) => {
  await p.evaluate(() => document.querySelector('#about')!.scrollIntoView({ behavior: 'instant' }));
  await p.waitForTimeout(600);
};

for (const [lang, path] of [['en', ''], ['es', 'es/']] as const) {
  for (const [tag, vp, mobile] of [
    ['desktop', { width: 1440, height: 900 }, false],
    ['mobile', { width: 390, height: 844 }, true],
  ] as const) {
    test(`Trinity rides the ~/ABOUT rule: ${lang} ${tag}`, async ({ browser, baseURL }) => {
      const B = baseURL!.endsWith('/') ? baseURL! : baseURL! + '/';
      const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile });
      await ctx.addInitScript(() => {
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
      await goAbout(p);
      await p.evaluate(() => {
        window.__cls = 0;
      });

      // decorative only: aria-hidden, nothing focusable
      const a11y = await p.evaluate(() => {
        const l = document.querySelector('.trin__lane')!;
        return {
          hidden: l.getAttribute('aria-hidden'),
          focusables: l.querySelectorAll('a,button,input,select,textarea,[tabindex]').length,
          rule: l.closest('.shead__rule') !== null && l.closest('#about') !== null,
          pe: getComputedStyle(l).pointerEvents,
        };
      });
      expect(a11y, JSON.stringify(a11y)).toEqual({ hidden: 'true', focusables: 0, rule: true, pe: 'none' });

      // she moves across the lane, and cycles wheel/suspension frames
      const seen = new Set<string>();
      const xs: number[] = [];
      for (let i = 0; i < 24; i++) {
        const s = await state(p);
        if (s.f) seen.add(s.f);
        if (s.mode === 'run') xs.push(s.x);
        await p.waitForTimeout(150);
      }
      expect(xs.length, 'was riding').toBeGreaterThan(5);
      expect(xs[xs.length - 1] !== xs[0], 'moves').toBe(true);
      expect(['ride1', 'ride2', 'ride3', 'ride4'].filter((f) => seen.has(f)).length >= 3, [...seen].join()).toBe(true);

      // geometry: tyres on the rule, the lane never reaches the title, the Japanese label or the windows below
      const geo = await p.evaluate(() => {
        const R = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const lane = R('#about .trin__lane'), rule = R('#about .shead__rule'), title = R('#about .shead__title'), n = R('#about .shead__n');
        const jpEl = document.querySelector('#about .shead__jp') as HTMLElement;
        const jp = getComputedStyle(jpEl).display === 'none' ? null : jpEl.getBoundingClientRect();
        const wins = [...document.querySelectorAll('#about .win')].map((e) => e.getBoundingClientRect());
        const hit = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const t = document.querySelector('.trin')!.getBoundingClientRect();
        return {
          laneOverText: [title, n, jp].filter(Boolean).some((r) => hit(lane, r!)),
          laneOverWins: wins.some((w) => hit(lane, w)),
          laneBottomOnRule: Math.abs(lane.bottom - rule.top) <= 1.5,
          laneInRule: lane.left >= rule.left - 0.5 && lane.right <= rule.right + 0.5,
          spriteBottomOnRule: Math.abs(t.bottom - rule.top) <= 1.5,
          spriteH: t.height,
          // everything of her that can be seen is inside the lane
          visibleLeft: Math.max(t.left, lane.left),
          visibleRight: Math.min(t.right, lane.right),
          jpHiddenOnPhone: jp === null,
        };
      });
      expect(geo.laneOverText, JSON.stringify(geo)).toBe(false);
      expect(geo.laneOverWins, JSON.stringify(geo)).toBe(false);
      expect(geo.laneBottomOnRule && geo.laneInRule && geo.spriteBottomOnRule, JSON.stringify(geo)).toBe(true);
      expect(mobile ? geo.spriteH >= 33 && geo.spriteH <= 42 : geo.spriteH >= 46 && geo.spriteH <= 54, String(geo.spriteH)).toBe(true);
      expect(geo.jpHiddenOnPhone).toBe(mobile);

      // zero layout shift while she rides
      await p.waitForTimeout(1200);
      const cls = await p.evaluate(() => window.__cls);
      expect(cls! < 0.01, 'cls=' + cls).toBe(true);

      // pauses off screen: far from the header her frame and position stay put
      await p.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      await p.waitForTimeout(500);
      const f1 = await state(p);
      await p.waitForTimeout(1200);
      const f2 = await state(p);
      expect(f1.x === f2.x && f1.f === f2.f, JSON.stringify([f1, f2])).toBe(true);

      // end to end: back at the header she crosses the whole rule and loops around
      await goAbout(p);
      const lane = await p.evaluate(() => document.querySelector('.trin__lane')!.clientWidth);
      await p.waitForFunction(() => (document.querySelector('.trin') as HTMLElement).dataset.mode === 'away', null, { timeout: 20000 });
      const wrap = await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.trin')!).transform).m41);
      expect(wrap > lane, `left the right end: ${wrap} > ${lane}`).toBe(true);
      await p.waitForFunction(() => (document.querySelector('.trin') as HTMLElement).dataset.mode === 'run', null, { timeout: 15000 });
      const again = await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.trin')!).transform).m41);
      expect(again < 0, 'enters from the left end: ' + again).toBe(true);
      expect(errs, 'no page errors').toEqual([]);
      await ctx.close();
    });
  }
}

for (const [tag, vp, mobile] of [
  ['desktop', { width: 1440, height: 900 }, false],
  ['mobile', { width: 390, height: 844 }, true],
] as const) {
  test(`Trinity reduced motion: static parked pose (${tag})`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(baseURL!);
    await enterGate(p, mobile);
    await goAbout(p);
    const a = await state(p);
    await p.waitForTimeout(2500);
    const c = await state(p);
    expect(a.mode === 'still' && a.f === 'park' && c.f === 'park' && a.x === c.x && a.x >= 0, JSON.stringify([a, c])).toBe(true);
    const vis = await p.evaluate(() => {
      const t = document.querySelector('.trin')!.getBoundingClientRect(), l = document.querySelector('.trin__lane')!.getBoundingClientRect();
      return t.left >= l.left - 0.5 && t.right <= l.right + 0.5;
    });
    expect(vis, 'parked fully inside the rule').toBe(true);
    await ctx.close();
  });
}
