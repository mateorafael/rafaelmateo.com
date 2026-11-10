import { test, expect, type Page } from '@playwright/test';
import { desktopContext, mobileContext, takeLog } from './helpers';

async function setup(browser: Parameters<typeof desktopContext>[0], baseURL: string, musicOff = false) {
  const ctx = await desktopContext(browser);
  if (musicOff) await ctx.addInitScript(() => localStorage.setItem('music', 'off'));
  await ctx.addInitScript(() => {
    window.__log = [];
    document.addEventListener('sfx', (e) => window.__log.push([(e as CustomEvent).detail, Math.round(performance.now())]));
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(baseURL);
  await p.click('#gate-enter');
  await p.waitForTimeout(2400);
  await takeLog(p);
  return [ctx, p] as const;
}

async function sweep(p: Page, sel: string, ms = 1500) {
  const l = p.locator(sel).first();
  await l.scrollIntoViewIfNeeded();
  await p.mouse.move(2, 450);
  await p.waitForTimeout(700);
  await takeLog(p);
  const r = await l.evaluate((el) => {
    const rg = document.createRange();
    rg.selectNodeContents(el);
    const rs = [...rg.getClientRects()].filter((x) => x.width > 0);
    const top = rs[0].top;
    const line = rs.filter((x) => Math.abs(x.top - top) < 3);
    const left = Math.min(...line.map((x) => x.left)),
      right = Math.max(...line.map((x) => x.right));
    return { x: left, y: top + rs[0].height / 2, w: right - left };
  });
  const steps = Math.round(ms / 16);
  const t0 = Date.now();
  for (let i = 0; i <= steps; i++) {
    await p.mouse.move(r.x + 2 + ((r.w - 4) * i) / steps, r.y);
    await p.waitForTimeout(16);
  }
  await p.waitForTimeout(200);
  return [await takeLog(p), Date.now() - t0] as const;
}

test.describe('typewriter text hover', () => {
  test('clacks, exclusions, ding, mute, touch', async ({ browser, baseURL }) => {
    let [ctx, p] = await setup(browser, baseURL!);
    let [log, dt] = await sweep(p, '.t-bio .win__body p:not(.prompt)');
    const names = log.map((x) => (x as [string, number])[0]);
    const clacks = names.filter((n) => n === 'clack').length;
    expect(clacks >= 5 && clacks <= Math.ceil((dt / 1000) * 14) + 1, `${clacks} clacks in ${dt}ms; ${JSON.stringify(names)}`).toBe(true);
    const scanAt = (log.find((x) => (x as [string, number])[0] === 'scan') as [string, number] | undefined)?.[1];
    const firstType = (log.find((x) => ['clack', 'thunk', 'ding'].includes((x as [string, number])[0])) as [string, number] | undefined)?.[1];
    expect(scanAt !== undefined && firstType! - scanAt! >= 150, `scan@${scanAt} first type@${firstType}`).toBe(true);
    const typing = log.filter((x) => ['clack', 'thunk', 'ding'].includes((x as [string, number])[0])) as [string, number][];
    const gaps = typing.map((x, i, a) => (i ? x[1] - a[i - 1][1] : 999));
    expect(Math.min(...gaps) >= 66, `min gap ${Math.min(...gaps)}ms`).toBe(true);

    [log] = await sweep(p, '.hero .btn--primary', 600);
    const btnNames = log.map((x) => (x as [string, number])[0]);
    expect(btnNames.includes('chirp') && !log.some((x) => ['clack', 'thunk'].includes((x as [string, number])[0])), JSON.stringify(btnNames)).toBe(true);

    [log] = await sweep(p, '.card--product[data-project=doctoresrd] .card__desc', 800);
    expect(!log.some((x) => ['clack', 'thunk'].includes((x as [string, number])[0])), JSON.stringify(log.map((x) => (x as [string, number])[0]))).toBe(true);

    [log] = await sweep(p, '.tl__desc', 1000);
    expect(log.some((x) => (x as [string, number])[0] === 'clack'), JSON.stringify(log.map((x) => (x as [string, number])[0]))).toBe(true);

    const para = await p.locator('.t-bio .win__body p:not(.prompt)').first().boundingBox();
    await p.mouse.move(para!.x + 40, para!.y + 8);
    await p.waitForTimeout(400);
    await takeLog(p);
    for (let i = 0; i < 20; i++) {
      await p.mouse.move(para!.x + 40 + (i % 2), para!.y + 8);
      await p.waitForTimeout(16);
    }
    log = await takeLog(p);
    expect(log.length === 0, JSON.stringify(log.map((x) => (x as [string, number])[0]))).toBe(true);

    await p.mouse.move(para!.x + para!.width + 30, para!.y + 8);
    await p.waitForTimeout(300);
    await takeLog(p);
    await p.mouse.move(para!.x + 60, para!.y + 8);
    for (let i = 0; i < 6; i++) {
      await p.mouse.wheel(0, 40);
      await p.mouse.move(para!.x + 60 + i * 30, para!.y + 8);
      await p.waitForTimeout(40);
    }
    log = await takeLog(p);
    expect(!log.some((x) => ['clack', 'thunk', 'ding'].includes((x as [string, number])[0])), JSON.stringify(log.map((x) => (x as [string, number])[0]))).toBe(true);

    await p.waitForTimeout(400);
    await p.locator('.t-bio .win__body p:not(.prompt)').first().scrollIntoViewIfNeeded();
    await p.waitForTimeout(700);
    const lines = await p.locator('.t-bio .win__body p:not(.prompt)').first().evaluate((el) => {
      const rg = document.createRange();
      rg.selectNodeContents(el);
      const out: [number, number][] = [];
      for (const r of rg.getClientRects()) {
        if (r.width > 40 && !out.some((o) => Math.abs(o[1] - (r.top + r.height / 2)) < 3)) out.push([r.left + 30, r.top + r.height / 2]);
      }
      return out;
    });
    await p.mouse.move(lines[0][0], lines[0][1]);
    await p.waitForTimeout(400);
    await takeLog(p);
    await p.mouse.move(lines[0][0] + 20, lines[0][1]);
    await p.waitForTimeout(120);
    await p.mouse.move(lines[1][0] + 20, lines[1][1]);
    await p.waitForTimeout(200);
    log = await takeLog(p);
    expect(log.some((x) => (x as [string, number])[0] === 'ding'), JSON.stringify(log.map((x) => (x as [string, number])[0]))).toBe(true);
    await ctx.close();

    [ctx, p] = await setup(browser, baseURL!, true);
    [log] = await sweep(p, '.t-bio .win__body p:not(.prompt)');
    expect(log.length, JSON.stringify(log)).toBe(0);
    await ctx.close();

    const tctx = await mobileContext(browser);
    await tctx.addInitScript(() => {
      window.__log = [];
      document.addEventListener('sfx', (e) => window.__log.push([(e as CustomEvent).detail, Math.round(performance.now())]));
    });
    const tp = await tctx.newPage();
    await tp.goto(baseURL!);
    await tp.tap('#gate-enter');
    await tp.waitForTimeout(2400);
    await takeLog(tp);
    await tp.locator('.t-bio .win__body p:not(.prompt)').first().scrollIntoViewIfNeeded();
    await tp.waitForTimeout(600);
    await takeLog(tp);
    await tp.locator('.t-bio .win__body p:not(.prompt)').first().tap();
    await tp.waitForTimeout(300);
    log = await takeLog(tp);
    expect(!log.some((x) => ['clack', 'thunk', 'ding'].includes((x as [string, number])[0])), JSON.stringify(log.map((x) => (x as [string, number])[0]))).toBe(true);
    await tctx.close();
  });
});
