import { test, expect } from '@playwright/test';
import { addSfxLog, desktopContext, mobileContext, enterGate, takeLog } from './helpers';

test.describe('projects carousel and HeartCORE card', () => {
  for (const kind of ['desktop', 'mobile'] as const) {
    test(`${kind}: order, controls, open/close, art`, async ({ browser, baseURL }) => {
      const ctx = kind === 'mobile' ? await mobileContext(browser) : await desktopContext(browser);
      await addSfxLog(ctx);
      const p = await ctx.newPage();
      const errs: string[] = [];
      p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(baseURL!);
      await enterGate(p, kind === 'mobile');

      const order = await p.$$eval('#projects [data-track] > .card', (cs) =>
        cs.map((c) => c.querySelector('.card__name')?.firstChild?.textContent?.trim()),
      );
      expect(order, `${kind}: order`).toEqual(['DoctoresRD', 'Meta Analyze Papers', 'CajitaRD', 'HeartCORE']);

      const car = await p.evaluate(() => {
        const c = document.querySelector('#projects [data-carousel]')!;
        return {
          static: c.classList.contains('is-static'),
          head: getComputedStyle(c.querySelector('.carousel__head')!).display,
          pos: document.querySelector('#projects [data-pos]')!.textContent,
        };
      });
      expect(car.static, `${kind}: 3 cards don't fit → controls shown`).toBe(false);
      expect(car.head).not.toBe('none');

      await p.$eval('#projects', (e) => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await p.waitForTimeout(400);
      for (let i = 0; i < 5 && !(await p.locator('#projects [data-next]').isDisabled()); i++) {
        await p.locator('#projects [data-next]').click();
        await p.waitForTimeout(700);
      }
      const after = await p.evaluate(() => [
        document.querySelector('#projects [data-pos]')!.textContent,
        (document.querySelector('#projects [data-next]') as HTMLButtonElement).disabled,
      ]);
      expect(String(after[0]).endsWith('4/4') && after[1] === true, `${kind}: next reaches the end ${JSON.stringify(after)}`).toBe(true);

      const card = p.locator('.card--product[data-project=heartcore]');
      const btn = card.locator('.card__toggle');
      expect(await card.locator('.badge-dev').isVisible()).toBe(true);
      expect(await card.locator('.card__teaser').textContent()).toContain('steel, blood');
      expect(await card.locator('.card__hint').isVisible()).toBe(true);
      expect(await card.locator('.btn--accent, .btn--ghost').count()).toBe(0);
      expect(await card.locator('.card__soon').count()).toBe(1);

      await p.evaluate(() => { window.__log.length = 0; });
      await btn.click();
      await p.waitForTimeout(600);
      expect(await btn.getAttribute('aria-expanded')).toBe('true');
      expect(await card.locator('.card__panel').isVisible()).toBe(true);
      expect(await card.locator('.tag').allTextContents()).toEqual(['God of War', 'Kingdom Hearts', 'Terminator']);

      await p.keyboard.press('Escape');
      await p.waitForTimeout(600);
      expect(await btn.getAttribute('aria-expanded')).toBe('false');
      expect(await card.locator('.card__panel').getAttribute('hidden')).not.toBeNull();

      await btn.click();
      await p.waitForTimeout(500);
      await card.locator('.card__close').click();
      await p.waitForTimeout(600);
      expect(await btn.getAttribute('aria-expanded')).toBe('false');
      expect(await btn.evaluate((b) => document.activeElement === b)).toBe(true);

      const log = await takeLog(p);
      expect(log.filter((x) => x === 'open').length, `${kind}: open/close sounds ${JSON.stringify(log)}`).toBe(2);
      expect(log.filter((x) => x === 'close').length).toBe(2);

      const img = await card.locator('img').evaluate((i) => ({
        src: (i as HTMLImageElement).currentSrc.split('/').pop(),
        lazy: (i as HTMLImageElement).loading,
        w: (i as HTMLImageElement).naturalWidth,
        pos: getComputedStyle(i).objectPosition,
      }));
      expect(img.lazy).toBe('lazy');
      expect(img.src?.endsWith('.avif')).toBe(true);
      expect(img.w).toBeGreaterThan(0);
      expect(errs, `${kind}: no page errors`).toEqual([]);
      await ctx.close();
    });
  }
});
