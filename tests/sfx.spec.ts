import { test, expect } from '@playwright/test';
import { addSfxLog, desktopContext, mobileContext, takeLog } from './helpers';

const cases: [string, string][] = [
  ['.ws', 'blip'],
  ['.hint', 'blip'],
  ['.hero .btn--primary', 'chirp'],
  ['.lang__btn[data-lang=es]', 'chirp'],
  ['#music-toggle', 'chirp'],
  ['.hero__term .win__bar', 'scan'],
  ['.t-bio .win__bar', 'scan'],
  ['.t-edu .win__bar', 'scan'],
  ['.pkg__list li', 'tick'],
  ['.interest', 'tick'],
  ['.timeline > li', 'tick'],
  ['.card--product[data-project=doctoresrd]', 'glitchBright'],
  ['.card--product[data-project=heartcore]', 'glitchHeavy'],
  ['.cform__send', 'chirp'],
  ['.contact__list a', 'chirp'],
];

async function hover(p: import('@playwright/test').Page, sel: string) {
  const l = p.locator(sel).first();
  await l.scrollIntoViewIfNeeded();
  await p.mouse.move(2, 400);
  await p.waitForTimeout(700);
  await takeLog(p);
  await l.hover({ force: true });
  await p.waitForTimeout(160);
  return (await takeLog(p)).filter(
    (n) => n !== 'lock' && typeof n === 'string' && !String(n).startsWith('scrollTick') && !['clack', 'thunk', 'ding'].includes(String(n)),
  );
}

test.describe('sound effects', () => {
  test('desktop: palette, throttle, scroll, mute', async ({ browser, baseURL }) => {
    const ctx = await desktopContext(browser);
    await ctx.addInitScript(() => {
      window.__log = [];
      window.__acCount = 0;
      document.addEventListener('sfx', (e) => window.__log.push((e as CustomEvent).detail));
      const AC = window.AudioContext;
      window.AudioContext = class extends AC {
        constructor(...a: ConstructorParameters<typeof AC>) {
          super(...a);
          window.__acCount = (window.__acCount || 0) + 1;
        }
      };
    });
    const p = await ctx.newPage();
    const errs: string[] = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(baseURL!);
    await p.locator('#gate-enter').hover();
    await p.waitForTimeout(200);
    expect(await takeLog(p), 'gate hover before click: silent').toEqual([]);
    expect(await p.evaluate(() => window.__acCount), 'no AudioContext before gate').toBe(0);
    await p.click('#gate-enter');
    await p.waitForTimeout(2300);
    expect(await takeLog(p), 'gate press+click').toEqual(['hum', 'startup']);
    expect(await p.evaluate(() => window.__acCount)).toBe(1);

    for (const [sel, want] of cases) {
      expect(await hover(p, sel), `hover ${sel}`).toEqual([want]);
    }

    const li = p.locator('.pkg__list').first().locator('li').nth(1);
    await li.scrollIntoViewIfNeeded();
    await p.mouse.move(2, 400);
    await p.waitForTimeout(700);
    await takeLog(p);
    const bb = await li.boundingBox();
    await p.mouse.move(bb!.x + 5, bb!.y + bb!.height / 2);
    await p.waitForTimeout(150);
    await p.mouse.move(bb!.x + bb!.width - 5, bb!.y + bb!.height / 2, { steps: 5 });
    await p.waitForTimeout(150);
    const win = await p.locator('#skills .win').first().boundingBox();
    await p.mouse.move(win!.x + 4, bb!.y + bb!.height / 2, { steps: 3 });
    await p.waitForTimeout(150);
    const nested = (await takeLog(p)).filter(
      (n) => n !== 'lock' && typeof n === 'string' && !String(n).startsWith('scrollTick') && !['clack', 'thunk', 'ding'].includes(String(n)),
    );
    expect(nested, 'innermost + no retrigger + outward silent').toEqual(['tick']);

    const lis = await p.locator('.pkg__list li').all();
    await p.mouse.move(2, 400);
    await p.waitForTimeout(150);
    await takeLog(p);
    const t0 = Date.now();
    for (const l of lis.slice(0, 30)) {
      const r = await l.boundingBox();
      if (r) await p.mouse.move(r.x + 10, r.y + r.height / 2);
    }
    const dt = Date.now() - t0;
    const n = (await takeLog(p)).filter(
      (x) => x !== 'lock' && typeof x === 'string' && !String(x).startsWith('scrollTick') && !['clack', 'thunk', 'ding'].includes(String(x)),
    ).length;
    expect(n <= Math.ceil(dt / 45) + 1 && n <= Math.ceil(dt / 1000) * 10, `rapid sweep: ${n} sounds for 30 items in ${dt}ms`).toBe(true);

    const count = (log: unknown[], name: string) => log.filter((x) => x === name).length;
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await p.waitForTimeout(400);
    await takeLog(p);
    await p.mouse.move(700, 450);
    for (let i = 0; i < 6; i++) {
      await p.mouse.wheel(0, 100);
      await p.waitForTimeout(60);
    }
    await p.waitForTimeout(400);
    let sl = await takeLog(p);
    const ticks = count(sl, 'scrollTick');
    expect(ticks >= 5 && ticks <= 9, 'wheel 600px → scrollTick x' + ticks + ' ' + JSON.stringify(sl)).toBe(true);
    // The spoon now sits between the hero and Projects, so the first section needs a bit more scrolling.
    for (let i = 0; i < 6; i++) {
      await p.mouse.wheel(0, 100);
      await p.waitForTimeout(60);
    }
    await p.waitForTimeout(400);
    const sl2 = await takeLog(p);
    expect(count(sl.concat(sl2), 'lock') >= 1, 'section lock on entering a section').toBe(true);

    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await p.waitForTimeout(400);
    await takeLog(p);
    const tw = Date.now();
    for (let i = 0; i < 20; i++) {
      await p.mouse.wheel(0, 150);
      await p.waitForTimeout(40);
    }
    const twd = Date.now() - tw;
    await p.waitForTimeout(300);
    sl = await takeLog(p);
    const nf = count(sl, 'scrollTick');
    expect(nf <= Math.ceil(((twd + 300) / 1000) * 14) + 1 && nf >= 8, `fast wheel 3000px in ${twd}ms → ${nf} ticks`).toBe(true);

    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await p.waitForTimeout(500);
    await takeLog(p);
    await p.mouse.move(2, 2);
    await p.keyboard.press('3');
    await p.waitForTimeout(1600);
    sl = await takeLog(p);
    expect([count(sl, 'scrollTick'), count(sl, 'lock') >= 1], 'key 3: no scroll ticks, lock plays').toEqual([0, true]);

    await p.keyboard.press('PageDown');
    await p.waitForTimeout(900);
    sl = await takeLog(p);
    expect(count(sl, 'scrollTick') >= 1, 'PageDown ticks').toBe(true);

    await p.locator('#p-doctoresrd-btn').click();
    await p.waitForTimeout(500);
    let log = await takeLog(p);
    expect(log.includes('open'), 'open includes open').toBe(true);
    await p.locator('[data-close=doctoresrd]').click();
    await p.waitForTimeout(500);
    log = await takeLog(p);
    expect([log.includes('close'), log.includes('press')], 'close includes close (no press)').toEqual([true, false]);
    await p.locator('.hero .btn--primary').click();
    await p.waitForTimeout(300);
    log = await takeLog(p);
    expect(log.includes('press'), 'button click press').toBe(true);

    await p.locator('#music-toggle').click();
    await p.waitForTimeout(400);
    await takeLog(p);
    for (const [sel] of cases.slice(0, 6)) await hover(p, sel);
    await p.locator('.hero .btn').first().click();
    await p.waitForTimeout(1200);
    await p.mouse.move(700, 450);
    for (let i = 0; i < 8; i++) {
      await p.mouse.wheel(0, 200);
      await p.waitForTimeout(50);
    }
    await p.waitForTimeout(500);
    expect(await takeLog(p), 'music off: all silent').toEqual([]);
    expect(errs).toEqual([]);
    await ctx.close();
  });

  test('silent entry, then enable music', async ({ browser, baseURL }) => {
    const ctx = await desktopContext(browser);
    await ctx.addInitScript(() => localStorage.setItem('music', 'off'));
    await ctx.addInitScript(() => {
      window.__log = [];
      window.__acCount = 0;
      document.addEventListener('sfx', (e) => window.__log.push((e as CustomEvent).detail));
      const AC = window.AudioContext;
      window.AudioContext = class extends AC {
        constructor(...a: ConstructorParameters<typeof AC>) {
          super(...a);
          window.__acCount = (window.__acCount || 0) + 1;
        }
      };
    });
    const p = await ctx.newPage();
    await p.goto(baseURL!);
    await p.click('#gate-enter');
    await p.waitForTimeout(2300);
    for (const [sel] of cases) await hover(p, sel);
    await p.locator('.hero .btn').first().click();
    await p.waitForTimeout(1200);
    await p.mouse.move(700, 450);
    for (let i = 0; i < 8; i++) {
      await p.mouse.wheel(0, 200);
      await p.waitForTimeout(50);
    }
    await p.waitForTimeout(500);
    expect(await takeLog(p), 'silent entry: no sfx').toEqual([]);
    expect(await p.evaluate(() => window.__acCount), 'silent entry: no AudioContext').toBe(0);
    await p.locator('#music-toggle').click();
    await p.waitForTimeout(600);
    await takeLog(p);
    expect(await hover(p, '.interest'), 'after enabling music: hover works').toEqual(['tick']);
    await p.mouse.move(700, 450);
    for (let i = 0; i < 4; i++) {
      await p.mouse.wheel(0, 100);
      await p.waitForTimeout(60);
    }
    await p.waitForTimeout(300);
    expect((await takeLog(p)).includes('scrollTick'), 'after enabling music: scroll ticks').toBe(true);
    await ctx.close();
  });

  test('touch: no hover sounds, taps press', async ({ browser, baseURL }) => {
    const ctx = await mobileContext(browser);
    await ctx.addInitScript(() => {
      window.__log = [];
      window.__acCount = 0;
      document.addEventListener('sfx', (e) => window.__log.push((e as CustomEvent).detail));
      const AC = window.AudioContext;
      window.AudioContext = class extends AC {
        constructor(...a: ConstructorParameters<typeof AC>) {
          super(...a);
          window.__acCount = (window.__acCount || 0) + 1;
        }
      };
    });
    const p = await ctx.newPage();
    await p.goto(baseURL!);
    await p.tap('#gate-enter');
    await p.waitForTimeout(2300);
    await takeLog(p);
    await p.evaluate(async () => {
      window.dispatchEvent(new Event('touchstart'));
      for (let i = 0; i < 12; i++) {
        scrollBy({ top: 60, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 70));
      }
    });
    await p.waitForTimeout(300);
    {
      const l = await takeLog(p);
      const n = l.filter((x) => x === 'scrollTickTouch').length;
      expect(n >= 5 && n <= 8, `touch scroll 720px → ${n} ticks`).toBe(true);
    }
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await p.waitForTimeout(300);
    await takeLog(p);
    await p.locator('.interest').first().scrollIntoViewIfNeeded();
    await p.locator('.interest').first().tap();
    await p.waitForTimeout(200);
    const tile = (await takeLog(p)).filter(
      (n) => n !== 'lock' && typeof n === 'string' && !String(n).startsWith('scrollTick') && !['clack', 'thunk', 'ding'].includes(String(n)),
    );
    expect(tile, 'touch tap on tile: silent').toEqual([]);
    await p.locator('.cform__send').scrollIntoViewIfNeeded();
    await p.evaluate(() => document.querySelector('.cform__send')!.addEventListener('click', (e) => e.preventDefault()));
    await p.locator('.cform__send').tap();
    await p.waitForTimeout(200);
    const press = (await takeLog(p)).filter(
      (n) => n !== 'lock' && typeof n === 'string' && !String(n).startsWith('scrollTick') && !['clack', 'thunk', 'ding'].includes(String(n)),
    );
    expect(press, 'touch tap on button: press only').toEqual(['press']);
    await ctx.close();
  });
});
