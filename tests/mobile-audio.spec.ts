import { test, expect, devices } from '@playwright/test';

test.describe('mobile audio unlock and touch scroll ticks', () => {
  for (const dev of ['Pixel 7', 'iPhone 13'] as const) {
    test(dev, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ ...devices[dev] });
      await ctx.addInitScript(() => {
        window.__log = [];
        window.__acs = [];
        document.addEventListener('sfx', (e) => window.__log.push((e as CustomEvent).detail));
        const AC = window.AudioContext;
        window.AudioContext = class extends AC {
          constructor(...a: ConstructorParameters<typeof AC>) {
            super(...a);
            window.__acs!.push(this);
          }
        };
        window.__session = { type: 'auto' };
        Object.defineProperty(navigator, 'audioSession', { value: window.__session });
      });
      const p = await ctx.newPage();
      const cdp = await ctx.newCDPSession(p);
      const errs: string[] = [];
      p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(baseURL!);
      const st = () =>
        p.evaluate(() => ({
          log: window.__log.splice(0),
          ac: window.__acs!.map((a) => a.state),
          n: window.__acs!.length,
          session: window.__session!.type,
          y: Math.round(scrollY),
        }));
      const drag = async (dist: number, steps = 10, ms = 30) => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 700 }] });
        for (let i = 1; i <= steps; i++) {
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [{ x: 200, y: 700 - (i * dist) / steps }],
          });
          await p.waitForTimeout(ms);
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };

      await p.tap('#gate-enter');
      await p.waitForTimeout(2300);
      let s = await st();
      expect(JSON.stringify(s.log), 'gate tap: startup, no hum on touch').toBe('["startup"]');
      expect(s.n === 1 && s.ac[0] === 'running', JSON.stringify(s.ac)).toBe(true);
      expect(s.session, 'audioSession.type = playback').toBe('playback');

      await drag(500);
      await p.waitForTimeout(800);
      s = await st();
      const t1 = s.log.filter((x) => x === 'scrollTickTouch').length;
      expect(t1 >= 3 && t1 <= 6 && !s.log.includes('scrollTick'), `${t1} ticks, y=${s.y}, ${JSON.stringify(s.log)}`).toBe(true);

      await drag(900, 12, 25);
      await p.waitForTimeout(800);
      s = await st();
      expect(s.log.includes('lock'), JSON.stringify(s.log)).toBe(true);

      await p.evaluate(async () => {
        window.dispatchEvent(new Event('touchstart'));
        window.dispatchEvent(new Event('touchend'));
        const blocker = (e: Event) => e.stopImmediatePropagation();
        window.addEventListener('scroll', blocker, true);
        for (let i = 0; i < 10; i++) {
          document.scrollingElement!.scrollTop += 50;
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 40)));
        }
        window.removeEventListener('scroll', blocker, true);
      });
      await p.waitForTimeout(400);
      s = await st();
      expect(s.log.filter((x) => x === 'scrollTickTouch').length >= 2, JSON.stringify(s.log)).toBe(true);

      await p.evaluate(() => window.__acs![0].suspend());
      await p.waitForTimeout(200);
      expect((await st()).ac[0]).toBe('suspended');
      await p.tap('.hero__name');
      await p.waitForTimeout(400);
      s = await st();
      expect(s.ac[0], 'tap resumes context').toBe('running');

      await drag(400);
      await p.waitForTimeout(600);
      s = await st();
      expect(s.log.includes('scrollTickTouch'), JSON.stringify(s.log)).toBe(true);

      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await p.waitForTimeout(300);
      await p.tap('#music-toggle');
      await p.waitForTimeout(400);
      await st();
      await drag(600);
      await p.waitForTimeout(800);
      s = await st();
      expect(s.log.length, `music off: ${JSON.stringify(s.log)}`).toBe(0);
      expect(errs).toEqual([]);
      await ctx.close();
    });
  }
});
