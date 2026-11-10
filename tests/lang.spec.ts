import { test, expect, type Browser, type Page } from '@playwright/test';

const st = async (p: Page) => ({
  path: new URL(p.url()).pathname,
  lang: await p.evaluate(() => document.documentElement.lang),
  h1: await p.evaluate(() => document.querySelector('.edu span:last-child')?.textContent?.slice(0, 12)),
  ls: await p.evaluate(() => [localStorage.getItem('lang'), localStorage.getItem('langChoice')]),
});

async function mk(browser: Browser, langs: string[], pre?: () => void) {
  const ctx = await browser.newContext({ locale: langs[0], extraHTTPHeaders: { 'Accept-Language': langs.join(',') } });
  await ctx.addInitScript((l) => {
    Object.defineProperty(navigator, 'languages', { get: () => l });
    Object.defineProperty(navigator, 'language', { get: () => l[0] });
  }, langs);
  if (pre) await ctx.addInitScript(pre);
  return ctx;
}

test.describe('language detection', () => {
  test('browser language, stale key, toggle, no-JS', async ({ browser, baseURL }) => {
    const B = baseURL!.endsWith('/') ? baseURL! : baseURL! + '/';
    const cases: [string, string[], string, string][] = [
      ['en-US', ['en-US', 'en'], '', 'en'],
      ['es-DO', ['es-DO', 'es'], '', 'es'],
      ['de', ['de-DE'], '', 'en'],
      ['en then es', ['en-US', 'es'], '', 'en'],
      ['es then en', ['es-ES', 'en'], '', 'es'],
      ['en browser on /es/', ['en-US'], 'es/', 'es'],
    ];
    for (const [name, langs, path, exp] of cases) {
      const c = await mk(browser, langs);
      const p = await c.newPage();
      await p.goto(B + path);
      await p.waitForTimeout(300);
      const s = await st(p);
      expect(s, name).toMatchObject({ lang: exp, path: exp === 'es' ? '/es/' : '/', ls: expect.arrayContaining([null]) });
      expect(s.ls[1], name).toBeNull();
      await c.close();
    }

    {
      const c = await mk(browser, ['en-US'], () => localStorage.setItem('lang', 'es'));
      const p = await c.newPage();
      await p.goto(B);
      await p.waitForTimeout(300);
      const s = await st(p);
      expect(s.lang, 'stale lang=es ignored, key removed').toBe('en');
      expect(s.ls[0]).toBeNull();
      await c.close();
    }

    {
      const c = await mk(browser, ['en-US']);
      const p = await c.newPage();
      await p.goto(B);
      await p.click('#gate-enter');
      await p.waitForTimeout(2000);
      await p.click('.lang__btn[data-lang=es]');
      await p.waitForTimeout(400);
      let s = await st(p);
      expect(s, 'toggle → es, saved langChoice').toMatchObject({ lang: 'es', path: '/es/', ls: [null, 'es'] });
      await p.click('.lang__btn[data-lang=en]');
      await p.waitForTimeout(400);
      s = await st(p);
      expect(s, 'toggle back → en').toMatchObject({ lang: 'en', path: '/', ls: [null, 'en'] });
      await p.click('.lang__btn[data-lang=es]');
      await p.waitForTimeout(300);
      await p.goto(B);
      await p.waitForTimeout(300);
      s = await st(p);
      expect(s.lang, 'reload / keeps explicit es').toBe('es');
      expect(s.path).toBe('/es/');
      await p.goBack();
      await p.waitForTimeout(300);
      await c.close();
    }

    {
      const c = await mk(browser, ['es-ES']);
      const p = await c.newPage();
      await p.goto(B);
      await p.waitForTimeout(300);
      const s = await st(p);
      expect(s.lang, 'es browser: no choice saved by auto-redirect').toBe('es');
      expect(s.ls[1]).toBeNull();
      await c.close();
    }

    for (const [u, l] of [['', 'en'], ['es/', 'es']] as const) {
      const r = await fetch(B + u, { redirect: 'manual' });
      const t = await r.text();
      expect(r.status, `no-JS ${u || '/'}`).toBe(200);
      expect(t).toContain(`<html lang="${l}"`);
      expect(t).toContain('hreflang="es"');
      expect(t).toContain('hreflang="en"');
    }
  });
});
