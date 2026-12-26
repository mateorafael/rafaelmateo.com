import { test, expect, type Browser, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Temporary break state: / and /es/ show the break notice plus the existing
 * Contact section (WhatsApp, GitHub, X). No portfolio sections, no gate, no
 * links to hidden sections, no email / LinkedIn / YouTube / phone text.
 */
const MSG = {
  en: 'Hey, I am taking a little break. But if you want to see stuff on GitHub or chat, you can contact me.',
  es: 'Hola, me estoy tomando un pequeño descanso. Pero si quieres ver cosas en GitHub o hablar, puedes contactarme.',
} as const;
const WA = {
  en: 'https://wa.me/18495818823?text=Hi%20Rafael',
  es: 'https://wa.me/18495818823?text=Hola%20Rafael',
} as const;

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).origin === new URL(page.url() || 'http://x').origin)
      errors.push(r.status() + ' ' + r.url());
  });
  return errors;
}

async function ctxWith(browser: Browser, langs: string[], viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport, locale: langs[0] });
  await ctx.addInitScript((l) => {
    Object.defineProperty(navigator, 'languages', { get: () => l });
    Object.defineProperty(navigator, 'language', { get: () => l[0] });
  }, langs);
  return ctx;
}

const visibleMessage = (p: Page) =>
  p.evaluate(() => {
    const lang = document.documentElement.lang;
    const el = document.querySelector<HTMLElement>(`[data-lang-text="${lang}"]`);
    return el && getComputedStyle(el).display !== 'none' ? el.textContent?.trim() : null;
  });

for (const lang of ['en', 'es'] as const) {
  for (const [kind, viewport] of [
    ['desktop', { width: 1440, height: 900 }],
    ['mobile', { width: 390, height: 844 }],
  ] as const) {
    test(`break page: message, contact links, nothing hidden or private (${lang}, ${kind})`, async ({
      browser,
      baseURL,
    }) => {
      const ctx = await ctxWith(browser, [lang === 'es' ? 'es-DO' : 'en-US'], viewport);
      const p = await ctx.newPage();
      const errors = watchErrors(p);
      const res = await p.goto(baseURL!.replace(/\/?$/, '/') + (lang === 'es' ? 'es/' : ''));
      expect(res?.status()).toBe(200);
      await p.waitForTimeout(1500);

      expect(await p.evaluate(() => document.documentElement.lang)).toBe(lang);
      await expect(p.locator('h1.break__msg')).toBeVisible();
      expect(await visibleMessage(p)).toBe(MSG[lang]);
      // The other language's message is in the HTML but not shown.
      const other = lang === 'en' ? 'es' : 'en';
      expect(await p.locator(`[data-lang-text="${other}"]`).isVisible()).toBe(false);

      // No intro gate covering the message.
      expect(await p.locator('#gate').count()).toBe(0);
      expect(await p.evaluate(() => document.documentElement.classList.contains('gating'))).toBe(false);

      // Existing Contact section with WhatsApp, GitHub and X.
      const contact = p.locator('#contact');
      await expect(contact).toBeVisible();
      const wa = contact.locator('a.btn--wa');
      await expect(wa).toBeVisible();
      await expect(wa).toHaveAttribute('href', WA[lang]);
      await expect(contact.locator('a[href="https://github.com/mateorafael"]')).toBeVisible();
      await expect(contact.locator('a[href="https://x.com/rafaelmateo"]')).toBeVisible();
      await expect(contact.locator('a[href="https://x.com/rafaelmateo"]')).toContainText('@rafaelmateo');

      // Top bar: brand + EN/ES toggle, no workspace links.
      await expect(p.locator('.bar .lang__btn[data-lang=en]')).toBeVisible();
      await expect(p.locator('.bar .lang__btn[data-lang=es]')).toBeVisible();
      expect(await p.locator('.bar__ws, .ws, .hints, [data-ws]').count()).toBe(0);

      // Hidden portfolio sections are gone.
      for (const sel of [
        '#projects',
        '#about',
        '#skills',
        '.hero',
        '#gate',
        '.hints',
        '.card--product',
        '[data-spoon]',
      ]) {
        expect(await p.locator(sel).count(), sel + ' should not be rendered').toBe(0);
      }
      // Every in-page anchor points at an element that exists.
      const broken = await p.evaluate(() =>
        [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
          .map((a) => a.getAttribute('href')!)
          .filter((h) => h.length > 1 && !document.getElementById(h.slice(1))),
      );
      expect(broken).toEqual([]);

      // Privacy: no form, no email, LinkedIn, YouTube, no visible phone number.
      expect(await p.locator('form, input, textarea, select').count()).toBe(0);
      const html = await p.content();
      expect(/mailto:|gmail\.com|linkedin|youtube/i.test(html)).toBe(false);
      expect(/mateo\s*(&amp;|&)\s*co|mala noche/i.test(html)).toBe(false);
      const text = await p.evaluate(() => document.body.innerText);
      expect(/849|581|8823|\+1\s*\(?\d{3}/.test(text), 'phone number visible as text').toBe(false);
      expect(/@|linkedin|youtube/i.test(text.replace(/rafael@mateo|@rafaelmateo/g, ''))).toBe(false);
      expect(html.includes('\u2014') || text.includes('\u2014'), 'em dash in page').toBe(false);

      // Simple metadata.
      expect(await p.title()).toBe('Rafael Mateo');
      await expect(p.locator('meta[name="description"]')).toHaveAttribute('content', MSG[lang]);
      const ld = await p.locator('script[type="application/ld+json"]').textContent();
      expect(ld).toContain('Rafael Mateo');
      expect(/SoftwareApplication|VideoGame|knowsAbout/.test(ld || '')).toBe(false);

      await p.waitForTimeout(500);
      expect(errors, 'console/page/network errors').toEqual([]);
      await ctx.close();
    });
  }
}

test('break page: browser language detection and EN/ES toggle', async ({ browser, baseURL }) => {
  const B = baseURL!.replace(/\/?$/, '/');
  for (const [langs, path, exp] of [
    [['en-US', 'en'], '', 'en'],
    [['es-DO', 'es'], '', 'es'],
    [['de-DE'], '', 'en'],
    [['es-ES', 'en'], '', 'es'],
    [['en-US', 'es'], '', 'en'],
    [['en-US'], 'es/', 'es'],
  ] as const) {
    const ctx = await ctxWith(browser, [...langs]);
    const p = await ctx.newPage();
    const errors = watchErrors(p);
    await p.goto(B + path);
    await p.waitForTimeout(500);
    expect(await p.evaluate(() => document.documentElement.lang), langs.join(',')).toBe(exp);
    expect(new URL(p.url()).pathname, langs.join(',')).toBe(exp === 'es' ? '/es/' : '/');
    expect(await visibleMessage(p)).toBe(MSG[exp]);
    expect(await p.title()).toBe('Rafael Mateo');
    expect(errors).toEqual([]);
    await ctx.close();
  }

  // Toggle switches language, URL, message, WhatsApp greeting and contact copy instantly.
  const ctx = await ctxWith(browser, ['en-US']);
  const p = await ctx.newPage();
  const errors = watchErrors(p);
  await p.goto(B);
  await p.waitForTimeout(500);
  await p.click('.lang__btn[data-lang=es]');
  await p.waitForTimeout(400);
  expect(new URL(p.url()).pathname).toBe('/es/');
  expect(await visibleMessage(p)).toBe(MSG.es);
  await expect(p.locator('#contact a.btn--wa')).toHaveAttribute('href', WA.es);
  await expect(p.locator('#contact .contact__intro')).toContainText('Escríbeme por WhatsApp');
  await expect(p.locator('meta[name="description"]')).toHaveAttribute('content', MSG.es);
  expect(await p.title()).toBe('Rafael Mateo');
  await p.click('.lang__btn[data-lang=es]');
  await p.waitForTimeout(300);
  expect(await p.evaluate(() => localStorage.getItem('langChoice'))).toBe('es');

  await p.click('.lang__btn[data-lang=en]');
  await p.waitForTimeout(400);
  expect(new URL(p.url()).pathname).toBe('/');
  expect(await visibleMessage(p)).toBe(MSG.en);
  await expect(p.locator('#contact a.btn--wa')).toHaveAttribute('href', WA.en);

  // Back returns to Spanish.
  await p.goBack();
  await p.waitForTimeout(400);
  expect(await visibleMessage(p)).toBe(MSG.es);

  // Back on Spanish: reload of / keeps the explicit Spanish choice.
  await p.click('.lang__btn[data-lang=es]');
  await p.waitForTimeout(300);
  expect(await p.evaluate(() => localStorage.getItem('langChoice'))).toBe('es');
  await p.goto(B);
  await p.waitForTimeout(400);
  expect(new URL(p.url()).pathname).toBe('/es/');
  expect(await visibleMessage(p)).toBe(MSG.es);
  expect(errors).toEqual([]);
  await ctx.close();
});

test('break page: server-rendered HTML, 404, sitemap, no em dashes in source', async ({ baseURL }) => {
  const B2 = baseURL!.replace(/\/?$/, '/');
  for (const [u, l, m] of [
    ['', 'en', MSG.en],
    ['es/', 'es', MSG.es],
  ] as const) {
    const r = await fetch(baseURL!.replace(/\/?$/, '/') + u, { redirect: 'manual' });
    const t = await r.text();
    expect(r.status, u || '/').toBe(200);
    expect(t).toContain(`<html lang="${l}"`);
    expect(t).toContain(m);
    expect(t).toContain('hreflang="es"');
    expect(t).toContain('hreflang="en"');
    expect(t).not.toContain('id="gate"');
    expect(t.includes('\u2014')).toBe(false);
  }
  const nf = await fetch(B2 + 'does-not-exist/');
  expect(nf.status).toBe(404);
  const sm = await fetch(B2 + 'sitemap.xml');
  expect(sm.status).toBe(200);
  for (const f of ['src/components/BreakPage.astro', 'src/data/siteMode.ts']) {
    expect(readFileSync(f, 'utf8').includes('\u2014'), f).toBe(false);
  }
});
