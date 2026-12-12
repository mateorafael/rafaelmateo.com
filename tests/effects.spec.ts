import { test, expect } from '@playwright/test';
import { desktopContext, mobileContext, enterGate } from './helpers';

async function open(browser: import('@playwright/test').Browser, baseURL: string, lang: 'en' | 'es', mobile = false, reducedMotion = false) {
  const ctx = mobile ? await mobileContext(browser, { reducedMotion: reducedMotion ? 'reduce' : 'no-preference' }) : await desktopContext(browser, { reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  await ctx.addInitScript((l) => localStorage.setItem('langChoice', l), lang);
  const p = await ctx.newPage();
  await p.goto((baseURL.endsWith('/') ? baseURL : baseURL + '/') + (lang === 'es' ? 'es/' : ''));
  await enterGate(p, mobile);
  return { ctx, p };
}

test.describe('tighter spacing', () => {
  for (const mobile of [false, true]) {
    test(`gap between sections stays small (${mobile ? 'mobile' : 'desktop'})`, async ({ browser, baseURL }) => {
      const { ctx, p } = await open(browser, baseURL!, 'en', mobile);
      const gaps = await p.evaluate(() => {
        const s = [...document.querySelectorAll<HTMLElement>('main section[data-section]')];
        // visible gap = last panel bottom of one section to the heading top of the next
        return s.slice(0, -1).map((a, i) => {
          const last = [...a.querySelectorAll('.win, .card, .carousel__more')].pop()!.getBoundingClientRect().bottom;
          const next = s[i + 1].querySelector('.shead')!.getBoundingClientRect().top;
          return Math.round(next - last);
        });
      });
      for (const g of gaps) expect(g, JSON.stringify(gaps)).toBeLessThanOrEqual(mobile ? 64 : 80);
      await ctx.close();
    });
  }
});

test.describe('projects carousel: Matrix transition', () => {
  test('tilts and glitches while it moves, then settles flat (button, key, dot)', async ({ browser, baseURL }) => {
    const { ctx, p } = await open(browser, baseURL!, 'en');
    await p.evaluate(() => document.getElementById('projects')!.scrollIntoView({ behavior: 'instant' }));
    await p.waitForTimeout(500);
    const seen = p.evaluate(
      () =>
        new Promise<{ fx: boolean; amt: number }>((res) => {
          const c = document.querySelector('#projects .carousel')!;
          const t0 = performance.now();
          const tick = () => {
            const amt = parseFloat(getComputedStyle(c).getPropertyValue('--amt') || '0');
            if (c.classList.contains('is-fx') && amt > 0.2) return res({ fx: true, amt });
            if (performance.now() - t0 > 2500) return res({ fx: false, amt });
            requestAnimationFrame(tick);
          };
          tick();
        }),
    );
    await p.locator('#projects [data-next]').click();
    expect((await seen).fx, 'is-fx and --amt rise during the move').toBe(true);
    await p.waitForTimeout(1200);
    const rest = await p.evaluate(() => {
      const c = document.querySelector('#projects .carousel')!;
      const card = c.querySelector<HTMLElement>('.card')!;
      return { fx: c.classList.contains('is-fx'), transform: getComputedStyle(card).transform, names: [...c.querySelectorAll('.card__name')].map((n) => n.firstChild!.textContent) };
    });
    expect(rest.fx).toBe(false);
    expect(rest.transform).toBe('none');
    expect(rest.names).toEqual(['DoctoresRD', 'Meta Analyze Papers', 'CajitaRD', 'HeartCORE']); // decode always resolves

    await p.locator('#projects [data-track]').focus();
    await p.keyboard.press('Home');
    await p.waitForTimeout(1200);
    expect(await p.locator('#projects [data-pos]').textContent()).toBe('1–2/4');
    await p.keyboard.press('End');
    await p.waitForTimeout(1200);
    expect(await p.locator('#projects [data-pos]').textContent()).toBe('3–4/4');
    await p.locator('#projects [data-dot="0"]').click();
    await p.waitForTimeout(1200);
    expect(await p.locator('#projects [data-pos]').textContent()).toBe('1–2/4');
    await ctx.close();
  });

  test('reduced motion: no tilt, no glitch, no decode', async ({ browser, baseURL }) => {
    const { ctx, p } = await open(browser, baseURL!, 'en', false, true);
    await p.evaluate(() => document.getElementById('projects')!.scrollIntoView({ behavior: 'instant' }));
    await p.waitForTimeout(400);
    await p.locator('#projects [data-next]').click();
    const mid = await p.evaluate(
      () =>
        new Promise<{ fx: boolean; names: (string | null)[] }>((res) => {
          setTimeout(() => {
            const c = document.querySelector('#projects .carousel')!;
            res({ fx: c.classList.contains('is-fx'), names: [...c.querySelectorAll('.card__name')].map((n) => n.firstChild!.textContent) });
          }, 60);
        }),
    );
    expect(mid.fx).toBe(false);
    expect(mid.names).toEqual(['DoctoresRD', 'Meta Analyze Papers', 'CajitaRD', 'HeartCORE']);
    await ctx.close();
  });
});

test.describe('Matrix spoon', () => {
  type P = import('@playwright/test').Page;
  const bodyD = (p: P) => p.locator('.spoon__body:not(.spoon__ghost)').first().getAttribute('d');
  const dishCenter = (p: P) =>
    p.evaluate(() => {
      const b = (document.querySelector('.spoon__dish') as unknown as SVGGraphicsElement).getBBox();
      return [b.x + b.width / 2, b.y + b.height / 2] as [number, number];
    });
  const phase = (p: P) => p.locator('[data-spoon]').getAttribute('data-phase');
  const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

  for (const lang of ['en', 'es'] as const) {
    test(`stands upright above Projects, EN/ES copy (${lang})`, async ({ browser, baseURL }) => {
      const { ctx, p } = await open(browser, baseURL!, lang);
      // placement: not in Contact, between the hero and Projects
      expect(await p.locator('#contact [data-spoon]').count()).toBe(0);
      const place = await p.evaluate(() => {
        const s = document.querySelector('[data-spoon]')!;
        const proj = document.getElementById('projects')!;
        const top = document.getElementById('top')!;
        const r = s.getBoundingClientRect();
        return {
          before: !!(s.compareDocumentPosition(proj) & Node.DOCUMENT_POSITION_FOLLOWING),
          after: !!(top.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING),
          gap: proj.getBoundingClientRect().top - r.bottom,
          aboveHeading: r.bottom <= proj.querySelector('.shead')!.getBoundingClientRect().top,
        };
      });
      expect(place.before && place.after && place.aboveHeading, JSON.stringify(place)).toBe(true);
      expect(place.gap, 'spoon sits close above Projects').toBeLessThan(120);

      // copy
      const spoon = p.locator('[data-spoon]');
      expect(await spoon.getAttribute('aria-label')).toBe(lang === 'es' ? 'Cuchara de Matrix. Mantén pulsado para doblar la realidad.' : 'Matrix spoon. Press and hold to bend reality.');
      // no visible caption around the spoon: the stage holds only the spoon, and it has no text
      expect(await p.locator('.spoon__hint').count()).toBe(0);
      expect(((await p.locator('.spoonstage').textContent()) ?? '').trim()).toBe('');
      const body = (await p.locator('body').textContent()) ?? '';
      expect(body.includes('there is no spoon') || body.includes('no existe la cuchara')).toBe(false);
      // sits snugly between the hero content and the Projects heading
      const near = await p.evaluate(() => {
        const hero = document.querySelector('.hero__grid')!.getBoundingClientRect().bottom;
        const b = (document.querySelector('.spoon__body:not(.spoon__ghost)') as unknown as SVGGraphicsElement).getBoundingClientRect();
        const head = document.querySelector('#projects .shead')!.getBoundingClientRect().top;
        return { above: Math.round(b.top - hero), below: Math.round(head - b.bottom) };
      });
      expect(near.above, 'gap hero -> spoon ' + JSON.stringify(near)).toBeGreaterThan(8);
      expect(near.above, 'gap hero -> spoon ' + JSON.stringify(near)).toBeLessThanOrEqual((p.viewportSize()!.width < 600 ? 56 : 90));
      expect(near.below, 'gap spoon -> Projects ' + JSON.stringify(near)).toBeLessThanOrEqual((p.viewportSize()!.width < 600 ? 40 : 64));

      // geometry: vertical, bowl on top (widest part in the upper part), handle straight down, centred on the axis
      const pts = nums((await bodyD(p))!);
      const xs = pts.filter((_, i) => i % 2 === 0);
      const ys = pts.filter((_, i) => i % 2 === 1);
      const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      expect((maxY - minY) / (maxX - minX), 'much taller than wide').toBeGreaterThan(3.5);
      expect(Math.abs((minX + maxX) / 2 - 100)).toBeLessThan(2);
      let widest = 0;
      let widestY = 0;
      for (let i = 0; i < xs.length; i++) if (Math.abs(xs[i] - 100) > widest) { widest = Math.abs(xs[i] - 100); widestY = ys[i]; }
      expect(widestY - minY, 'bowl is at the top').toBeLessThan((maxY - minY) * 0.4);
      const handle = xs.filter((_, i) => ys[i] > minY + (maxY - minY) * 0.7);
      expect(Math.max(...handle) - Math.min(...handle), 'handle is slim and straight').toBeLessThan(14);

      // contact is balanced: the intro on the left, the GitHub and X links filling the right side
      if (lang === 'en') {
        const c = await p.evaluate(() => {
          const win = document.querySelector('#contact .win')!.getBoundingClientRect();
          const list = document.querySelector('#contact .contact__list')!.getBoundingClientRect();
          const side = document.querySelector('.contact__side')!.getBoundingClientRect();
          return { win: [win.left, win.right], list: [list.left, list.right], side: [side.left, side.right] };
        });
        expect(c.list[0]).toBeGreaterThan(c.side[1] - 1);
        expect(c.win[1] - c.list[1], JSON.stringify(c)).toBeLessThan(60);
      }
      await ctx.close();
    });
  }

  test('hold: it shakes first, then slowly circles for as long as it is held, and stops on release', async ({ browser, baseURL }) => {
    const { ctx, p } = await open(browser, baseURL!, 'en');
    const spoon = p.locator('[data-spoon]');
    await spoon.scrollIntoViewIfNeeded();
    await p.waitForTimeout(900);
    const rest = await bodyD(p);
    expect(await phase(p)).toBe('idle');

    await spoon.hover();
    await p.mouse.down();
    // phase 1: resistance, it trembles (every frame differs) but stays upright
    const shakes = new Set<string>();
    let drift = 0;
    for (let i = 0; i < 12; i++) {
      await p.waitForTimeout(40);
      shakes.add((await bodyD(p))!);
      drift = Math.max(drift, Math.abs((await dishCenter(p))[0] - 100));
    }
    expect(await spoon.getAttribute('aria-pressed')).toBe('true');
    expect(await phase(p)).toBe('tension');
    expect(shakes.size, 'trembles').toBeGreaterThanOrEqual(6);
    expect(drift, 'still upright while it shakes').toBeLessThan(18);
    expect(Number(await p.evaluate(() => getComputedStyle(document.querySelector('.spoon')!).getPropertyValue('--tn')))).toBeGreaterThan(0.2);

    // phase 2: reality breaks (about 0.8 s), then a slow circle
    await p.waitForTimeout(900);
    expect(await phase(p)).toBe('orbit');
    const trace: [number, number][] = [];
    for (let i = 0; i < 60; i++) {
      await p.waitForTimeout(100);
      trace.push(await dishCenter(p));
    }
    const tx = trace.map((t) => t[0]);
    const ty = trace.map((t) => t[1]);
    expect(Math.min(...tx), 'swings left').toBeLessThan(100 - 14);
    expect(Math.max(...tx), 'swings right').toBeGreaterThan(100 + 14);
    expect(Math.max(...ty) - Math.min(...ty), 'traces a circle, not a line').toBeGreaterThan(2);
    const steps = tx.slice(1).map((x, i) => Math.abs(x - tx[i]));
    expect(Math.max(...steps), 'slow and smooth: the tremor is gone').toBeLessThan(14);
    expect(await phase(p)).toBe('orbit'); // still circling while held

    // release: the circle stops, it eases back upright
    await p.mouse.up();
    await p.waitForTimeout(120);
    expect(await spoon.getAttribute('aria-pressed')).toBe('false');
    expect(await phase(p)).toBe('release');
    const r1 = Math.abs((await dishCenter(p))[0] - 100);
    await p.waitForTimeout(500);
    const r2 = Math.abs((await dishCenter(p))[0] - 100);
    expect(r2, 'no more orbiting after release').toBeLessThanOrEqual(r1 + 1);
    await p.waitForTimeout(2600);
    expect(await phase(p)).toBe('idle');
    expect(await bodyD(p)).toBe(rest);
    await ctx.close();
  });

  test('keyboard: Space holds, release returns it upright', async ({ browser, baseURL }) => {
    const { ctx, p } = await open(browser, baseURL!, 'es');
    const spoon = p.locator('[data-spoon]');
    await spoon.scrollIntoViewIfNeeded();
    await p.waitForTimeout(700);
    const rest = await bodyD(p);
    await spoon.focus();
    await p.keyboard.down('Space');
    await p.waitForTimeout(300);
    expect(await phase(p)).toBe('tension');
    await p.waitForTimeout(1500);
    expect(await phase(p)).toBe('orbit');
    expect(await bodyD(p)).not.toBe(rest);
    await p.keyboard.up('Space');
    await p.waitForTimeout(2800);
    expect(await phase(p)).toBe('idle');
    expect(await bodyD(p)).toBe(rest);
    await ctx.close();
  });

  test('touch: press and hold on mobile, stays on screen while it circles', async ({ browser, baseURL }) => {
    const { ctx, p } = await open(browser, baseURL!, 'en', true);
    const spoon = p.locator('[data-spoon]');
    await spoon.scrollIntoViewIfNeeded();
    await p.waitForTimeout(700);
    const rest = await bodyD(p);
    await spoon.dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0 });
    await p.waitForTimeout(300);
    expect(await phase(p)).toBe('tension');
    await p.waitForTimeout(1200);
    expect(await phase(p)).toBe('orbit');
    let left = 1e9;
    let right = -1e9;
    for (let i = 0; i < 25; i++) {
      await p.waitForTimeout(200);
      const b = await p.locator('.spoon__body:not(.spoon__ghost)').first().boundingBox();
      left = Math.min(left, b!.x);
      right = Math.max(right, b!.x + b!.width);
    }
    expect(await p.evaluate(() => document.documentElement.scrollWidth), 'no sideways scrolling').toBeLessThanOrEqual(390);
    expect(left, 'inside the screen (left)').toBeGreaterThan(0);
    expect(right, 'inside the screen (right)').toBeLessThan(390);
    await spoon.dispatchEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true });
    await p.waitForTimeout(2800);
    expect(await phase(p)).toBe('idle');
    expect(await bodyD(p)).toBe(rest);
    await ctx.close();
  });

  test('reduced motion: a clean static bend while held, no shake or orbit, upright on release', async ({ browser, baseURL }) => {
    const { ctx, p } = await open(browser, baseURL!, 'en', false, true);
    const spoon = p.locator('[data-spoon]');
    await spoon.scrollIntoViewIfNeeded();
    await p.waitForTimeout(700);
    const rest = await bodyD(p);
    await spoon.focus();
    await p.keyboard.down('Enter');
    await p.waitForTimeout(150);
    const a = await bodyD(p);
    const ca = await dishCenter(p);
    expect(a).not.toBe(rest);
    expect(Math.abs(ca[0] - 100), 'visibly bent').toBeGreaterThan(10);
    for (let i = 0; i < 8; i++) {
      await p.waitForTimeout(250);
      expect(await bodyD(p), 'static: no shake, no orbit').toBe(a);
    }
    expect(Number(await p.locator('[data-spoon-cracks]').evaluate((e) => getComputedStyle(e).opacity))).toBe(0);
    await p.keyboard.up('Enter');
    await p.waitForTimeout(150);
    expect(await bodyD(p)).toBe(rest);
    expect(await phase(p)).toBe('idle');
    await ctx.close();
  });
});
