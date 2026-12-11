import { test, expect } from '@playwright/test';
import { desktopContext, mobileContext } from './helpers';

const langs = [
  ['en', '', 'ServiceNow development'],
  ['es', 'es/', 'Desarrollo en ServiceNow'],
] as const;

for (const [lang, path, skill] of langs) {
  test(`ServiceNow expertise in Skills and JSON-LD knowsAbout (${lang})`, async ({ page, baseURL }) => {
    const B = baseURL!.endsWith('/') ? baseURL! : baseURL! + '/';
    await page.goto(B + path);
    const items = page.locator('#skills .pkg--fullstack .pkg__list li');
    await expect(items.filter({ hasText: skill })).toHaveCount(1);
    const count = await page.locator('#skills .pkg__list li').count();
    const foot = (await page.locator('#skills .pkgs__foot .ok').textContent())!.trim();
    expect(Number(foot)).toBe(count);
    const knows = await page.evaluate(() => {
      const g = JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!)['@graph'] as { '@id': string; knowsAbout?: string[] }[];
      return g.find((n) => n['@id'].endsWith('/#person'))!.knowsAbout!;
    });
    expect(knows).toContain('ServiceNow');
    expect(knows).toContain('ServiceNow development');
    const html = await page.content();
    expect(html).not.toContain('—');
    expect(html.toLowerCase()).not.toContain('linkedin.com');
  });
}

for (const [kind, mk] of [
  ['desktop', desktopContext],
  ['mobile', mobileContext],
] as const) {
  for (const [lang, path] of langs) {
    test(`footer has a visible GitHub link (${kind}, ${lang})`, async ({ browser, baseURL }) => {
      const B = baseURL!.endsWith('/') ? baseURL! : baseURL! + '/';
      const ctx = await mk(browser);
      const page = await ctx.newPage();
      await page.goto(B + path);
      const link = page.locator('.foot .foot__links a[href="https://github.com/mateorafael"]');
      await expect(link).toHaveCount(1);
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeVisible();
      await expect(link).toHaveText('GitHub');
      await expect(link).toHaveAttribute('target', '_blank');
      expect(await link.getAttribute('rel')).toContain('noopener');
      const box = (await link.boundingBox())!;
      const vp = page.viewportSize()!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
      const lane = await page.locator('.foot__lane').boundingBox();
      const foot = (await page.locator('.foot').boundingBox())!;
      if (lane) expect(lane.y + lane.height).toBeLessThanOrEqual(box.y + 1);
      expect(box.y).toBeGreaterThanOrEqual(foot.y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await ctx.close();
    });
  }
}
