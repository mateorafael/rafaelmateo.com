import { test, expect, type Page } from '@playwright/test';
import { desktopContext, enterGate } from './helpers';

/**
 * Contact section: no WhatsApp, an intake form instead. /api/contact is mocked here
 * (the static preview server has no functions); the endpoint itself is covered in contact-api.spec.ts.
 */
const EMAIL = 'rafaelarturomateo@gmail.com';

async function open(page: Page, lang: 'en' | 'es', baseURL: string) {
  await page.goto((baseURL.endsWith('/') ? baseURL : baseURL + '/') + (lang === 'es' ? 'es/' : ''));
  await enterGate(page);
  await page.locator('#contact-form').scrollIntoViewIfNeeded();
}

for (const lang of ['en', 'es'] as const) {
  test.describe(`contact form (${lang})`, () => {
    test('no WhatsApp, no public email, no Mala Noche, no Happy Clients', async ({ browser, baseURL }) => {
      const ctx = await desktopContext(browser);
      const p = await ctx.newPage();
      await open(p, lang, baseURL!);
      const html = await p.content();
      expect(/whatsapp|wa\.me|18495818823/i.test(html), 'WhatsApp left on the page').toBe(false);
      expect(html.includes(EMAIL) || /gmail\.com|mailto:/i.test(html), 'email visible on the page').toBe(false);
      expect(/happy clients|clientes felices|mala noche|id="clients"/i.test(html)).toBe(false);
      expect(/mateo\s*(&amp;|&)\s*co/i.test(html)).toBe(false);
      expect(/Cybermoon S\.R\.L\./.test(html)).toBe(true);
      expect(/\bindependent|independiente/i.test(await p.locator('main').innerText())).toBe(false);
      expect(/—/.test(await p.locator('#contact').innerText())).toBe(false);
      await ctx.close();
    });

    test('validates, sends, shows success and then errors', async ({ browser, baseURL }) => {
      const ctx = await desktopContext(browser);
      const p = await ctx.newPage();
      const posts: Record<string, string>[] = [];
      let fail = false;
      await p.route('**/api/contact', async (route) => {
        posts.push(route.request().postDataJSON());
        await new Promise((r) => setTimeout(r, 250));
        await route.fulfill({ status: fail ? 502 : 200, contentType: 'application/json', body: JSON.stringify({ ok: !fail }) });
      });
      await open(p, lang, baseURL!);

      // Empty submit: three inline errors, nothing sent, focus on the first field.
      await p.locator('.cform__send').click();
      await expect(p.locator('.cform__err:visible')).toHaveCount(3);
      expect(await p.evaluate(() => document.activeElement?.id)).toBe('cf-name');
      expect(posts.length).toBe(0);

      // Bad email only.
      await p.fill('#cf-name', 'Ana Pérez');
      await p.fill('#cf-email', 'not-an-email');
      await p.fill('#cf-message', 'Hola, necesito un sitio web.');
      await p.locator('.cform__send').click();
      await expect(p.locator('.cform__err:visible')).toHaveCount(1);
      await expect(p.locator('#err-email')).toBeVisible();
      expect(posts.length).toBe(0);

      // Valid: button locks while sending, then the success line shows and the form clears.
      await p.fill('#cf-email', 'ana@example.com');
      await p.fill('#cf-company', 'Ana SRL');
      await p.locator('.cform__send').click();
      await expect(p.locator('.cform__send')).toBeDisabled();
      await expect(p.locator('#cform-sent')).toBeVisible();
      await expect(p.locator('.cform__send')).toBeEnabled();
      expect(posts.length).toBe(1);
      expect(posts[0]).toMatchObject({ name: 'Ana Pérez', email: 'ana@example.com', company: 'Ana SRL', message: 'Hola, necesito un sitio web.', website: '', lang });
      expect(await p.inputValue('#cf-name')).toBe('');

      // Server failure: error line, the typed text is kept so nothing is lost.
      fail = true;
      await p.fill('#cf-name', 'Ana');
      await p.fill('#cf-email', 'ana@example.com');
      await p.fill('#cf-message', 'Segundo intento');
      await p.locator('.cform__send').click();
      await expect(p.locator('#cform-error')).toBeVisible();
      await expect(p.locator('#cform-sent')).toBeHidden();
      expect(await p.inputValue('#cf-message')).toBe('Segundo intento');
      await ctx.close();
    });

    test('honeypot is invisible and the form is labelled', async ({ browser, baseURL }) => {
      const ctx = await desktopContext(browser);
      const p = await ctx.newPage();
      await open(p, lang, baseURL!);
      const trap = await p.locator('#cf-website').boundingBox();
      expect(trap === null || trap.x < -1000 || trap.width <= 1).toBe(true);
      expect(await p.locator('.cform__trap').getAttribute('aria-hidden')).toBe('true');
      for (const id of ['cf-name', 'cf-email', 'cf-company', 'cf-message']) {
        expect(await p.locator(`label[for=${id}]`).count(), id).toBe(1);
      }
      await ctx.close();
    });
  });
}
