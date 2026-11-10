import { test, expect } from '@playwright/test';
import { addSfxLog, desktopContext, mobileContext, enterGate, takeLog } from './helpers';

test.describe('Meta Analyze Papers card', () => {
  for (const kind of ['desktop', 'mobile'] as const) {
    test(`${kind}: face, link, tech, sounds`, async ({ browser, baseURL }) => {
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
      expect(order).toEqual(['DoctoresRD', 'Meta Analyze Papers', 'CajitaRD', 'HeartCORE']);

      const car = await p.evaluate(() => {
        const c = document.querySelector('#projects [data-carousel]')!;
        return {
          static: c.classList.contains('is-static'),
          head: getComputedStyle(c.querySelector('.carousel__head')!).display,
        };
      });
      expect(car.static).toBe(false);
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
      expect(String(after[0]).endsWith('4/4') && after[1] === true, JSON.stringify(after)).toBe(true);

      const card = p.locator('.card--product[data-project=meta-analyze-papers]');
      const btn = card.locator('.card__toggle');
      const pos0 = await p.evaluate(() => document.querySelector('#projects [data-pos]')!.textContent || '');
      if (kind === 'mobile') {
        expect(pos0.trim().endsWith('4/4') && !pos0.includes('–'), pos0).toBe(true);
      } else {
        expect(pos0.includes('3–4/4') || pos0.includes('3-4/4'), pos0).toBe(true);
      }

      await card.scrollIntoViewIfNeeded();
      expect(await card.locator('.plate--own img').isVisible()).toBe(true);
      expect((await card.locator('.card__name').textContent())?.trim()).toBe('Meta Analyze Papers');
      expect(await card.locator('.card__teaser').textContent()).toContain('publish-ready meta-analysis');
      expect(await card.locator('.card__hint').isVisible()).toBe(true);
      expect(await card.locator('.badge-dev').count()).toBe(0);

      const links = await card.locator('a').evaluateAll((as) =>
        as.map((a) => [(a as HTMLAnchorElement).href, a.target, a.rel, (a.textContent || '').replace(/\s+/g, ' ').trim()]),
      );
      expect(links).toHaveLength(1);
      expect(links[0][0]).toBe('https://metaanalyzepapers.com/');
      expect(links[0][1]).toBe('_blank');
      expect(links[0][2]).toBe('noopener noreferrer');
      expect(String(links[0][3])).toContain('Check it out');

      if (kind === 'desktop') {
        await p.evaluate(() => { window.__log.length = 0; });
        await p.mouse.move(5, 5);
        await p.waitForTimeout(300);
        await card.locator('.card__teaser').hover();
        await p.waitForTimeout(400);
        const l = await p.evaluate(() => window.__log.filter((x) => typeof x === 'string' && !/clack|thunk|ding|scroll|lock/.test(x)));
        expect(l[0], JSON.stringify(l)).toBe('glitchPaper');
      }

      await p.evaluate(() => { window.__log.length = 0; });
      await btn.click();
      await p.waitForTimeout(600);
      expect(await btn.getAttribute('aria-expanded')).toBe('true');
      expect(await card.locator('.card__panel').isVisible()).toBe(true);
      expect(await card.locator('.tag').allTextContents()).toEqual(['React', 'TanStack Router', 'Vite', 'Tailwind CSS', 'Vercel']);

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
      expect(log.filter((x) => x === 'open').length).toBe(2);
      expect(log.filter((x) => x === 'close').length).toBe(2);

      const img = await card.locator('img').evaluate((i) => ({
        src: (i as HTMLImageElement).currentSrc.split('/').pop(),
        lazy: (i as HTMLImageElement).loading,
        w: (i as HTMLImageElement).naturalWidth,
      }));
      expect(img.lazy).toBe('lazy');
      expect(img.src?.endsWith('.avif')).toBe(true);
      expect(img.w).toBe(719);
      expect(errs).toEqual([]);
      await ctx.close();
    });
  }
});
