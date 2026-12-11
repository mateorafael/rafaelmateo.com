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
  for (const lang of ['en', 'es'] as const) {
    test(`hold bends it, release eases it back (${lang})`, async ({ browser, baseURL }) => {
      const { ctx, p } = await open(browser, baseURL!, lang);
      const spoon = p.locator('[data-spoon]');
      await spoon.scrollIntoViewIfNeeded();
      await p.waitForTimeout(900);
      const d = () => p.locator('.spoon__body').last().getAttribute('d');
      const rest = await d();
      expect(await spoon.getAttribute('aria-label')).toBe(lang === 'es' ? 'Cuchara de Matrix. Mantén pulsado para doblarla.' : 'Matrix spoon. Press and hold to bend it.');
      expect(await p.locator('.spoon__hint').textContent()).toContain(lang === 'es' ? 'no existe la cuchara' : 'there is no spoon');

      await spoon.hover({ position: { x: 200, y: 100 } });
      await p.mouse.down();
      await p.waitForTimeout(1600);
      expect(await spoon.getAttribute('aria-pressed')).toBe('true');
      const bent = await d();
      expect(bent).not.toBe(rest);
      await p.mouse.up();
      await p.waitForTimeout(2600);
      expect(await spoon.getAttribute('aria-pressed')).toBe('false');
      expect(await d()).toBe(rest);

      // keyboard hold
      await spoon.focus();
      await p.keyboard.down('Space');
      await p.waitForTimeout(1600);
      expect(await d()).not.toBe(rest);
      await p.keyboard.up('Space');
      await p.waitForTimeout(2600);
      expect(await d()).toBe(rest);
      await ctx.close();
    });
  }

  test('touch: press and hold works on mobile', async ({ browser, baseURL }) => {
    const { ctx, p } = await open(browser, baseURL!, 'en', true);
    const spoon = p.locator('[data-spoon]');
    await spoon.scrollIntoViewIfNeeded();
    await p.waitForTimeout(600);
    const d = () => p.locator('.spoon__body').last().getAttribute('d');
    const rest = await d();
    await spoon.dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0 });
    await p.waitForTimeout(1600);
    expect(await d()).not.toBe(rest);
    await spoon.dispatchEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true });
    await p.waitForTimeout(2600);
    expect(await d()).toBe(rest);
    await ctx.close();
  });

  test('reduced motion: still bends, instantly, with no ripple', async ({ browser, baseURL }) => {
    const { ctx, p } = await open(browser, baseURL!, 'en', false, true);
    const spoon = p.locator('[data-spoon]');
    await spoon.scrollIntoViewIfNeeded();
    await p.waitForTimeout(600);
    const d = () => p.locator('.spoon__body').last().getAttribute('d');
    const rest = await d();
    await spoon.focus();
    await p.keyboard.down('Enter');
    await p.waitForTimeout(100);
    const a = await d();
    expect(a).not.toBe(rest);
    await p.waitForTimeout(400);
    expect(await d()).toBe(a); // static: no wobble
    await p.keyboard.up('Enter');
    await p.waitForTimeout(100);
    expect(await d()).toBe(rest);
    await ctx.close();
  });
});
