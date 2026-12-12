import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { desktopContext, mobileContext, enterGate } from './helpers';

/**
 * Contact section: GitHub and X links only. No message form, no /api/contact,
 * no public email, no WhatsApp.
 */
const EMAIL = 'rafaelarturomateo@gmail.com';

function walk(dir: string, out: string[] = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

async function open(page: Page, lang: 'en' | 'es', baseURL: string, mobile: boolean) {
  await page.goto((baseURL.endsWith('/') ? baseURL : baseURL + '/') + (lang === 'es' ? 'es/' : ''));
  await enterGate(page, mobile);
  await page.locator('#contact .contact').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
}

const copy = {
  en: { intro: 'Got an idea, a project or just want to talk math, data or AI? You can find me on GitHub and X.', note: '# The best way to reach me.' },
  es: { intro: '¿Tienes una idea, un proyecto o simplemente quieres hablar de matemáticas, datos o IA? Me encuentras en GitHub y en X.', note: '# La mejor forma de contactarme.' },
} as const;

for (const lang of ['en', 'es'] as const) {
  for (const kind of ['desktop', 'mobile'] as const) {
    test(`contact: GitHub and X only, no form (${lang}, ${kind})`, async ({ browser, baseURL }) => {
      const mobile = kind === 'mobile';
      const ctx = await (mobile ? mobileContext(browser) : desktopContext(browser));
      const p = await ctx.newPage();
      await open(p, lang, baseURL!, mobile);

      const html = await p.content();
      expect(await p.locator('form, input, textarea, select').count(), 'form or fields left on the page').toBe(0);
      expect(await p.locator('#contact-form, .cform, [action*="/api/"]').count()).toBe(0);
      expect(/api\/contact|contact-form|cform/i.test(html), '/api/contact or form markup referenced').toBe(false);
      expect(/whatsapp|wa\.me|18495818823/i.test(html), 'WhatsApp left on the page').toBe(false);
      expect(html.includes(EMAIL) || /gmail\.com|mailto:/i.test(html), 'email visible on the page').toBe(false);
      expect(/linkedin|youtube/i.test(html), 'LinkedIn or YouTube on the page').toBe(false);
      expect(/happy clients|clientes felices|mala noche|id="clients"/i.test(html)).toBe(false);
      expect(/mateo\s*(&amp;|&)\s*co/i.test(html)).toBe(false);
      expect(/Cybermoon S\.R\.L\./.test(html)).toBe(true);

      const contact = p.locator('#contact');
      const text = await contact.innerText();
      expect(text).toContain(copy[lang].intro);
      expect(text).toContain(copy[lang].note);
      expect(/send me a message|envíame un mensaje|new-message|nuevo-mensaje/i.test(text), 'form copy left').toBe(false);
      expect(/—/.test(text), 'em dash in contact').toBe(false);

      const links = contact.locator('.contact__list a');
      await expect(links).toHaveCount(2);
      await expect(links.nth(0)).toHaveAttribute('href', 'https://github.com/mateorafael');
      await expect(links.nth(1)).toHaveAttribute('href', 'https://x.com/rafaelmateo');
      await expect(links.nth(0)).toBeVisible();
      await expect(links.nth(1)).toBeVisible();
      await expect(links.nth(0)).toHaveText(/github\.com\/mateorafael/);
      await expect(links.nth(1)).toHaveText(/@rafaelmateo/);

      // Every link sits inside the contact window, and the page has no horizontal overflow.
      const box = await p.evaluate(() => {
        const win = document.querySelector('#contact .win')!.getBoundingClientRect();
        const body = document.querySelector('#contact .win__body')!.getBoundingClientRect();
        const ls = [...document.querySelectorAll('#contact .contact__list a')].map((a) => a.getBoundingClientRect());
        return {
          inside: ls.every((r) => r.left >= body.left && r.right <= body.right && r.width > 0 && r.height > 0),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          winW: win.width,
        };
      });
      expect(box.inside, JSON.stringify(box)).toBe(true);
      expect(box.overflow, 'horizontal overflow').toBeLessThanOrEqual(0);
      await ctx.close();
    });
  }
}

test('built site and sources have no contact form or /api/contact', async () => {
  for (const dir of ['dist', 'src']) {
    for (const f of walk(dir)) {
      if (!/\.(html|js|mjs|css|astro|ts|json|xml|txt)$/.test(f)) continue;
      const s = readFileSync(f, 'utf8');
      expect(/api\/contact|contact-form|cform|initContactForm/i.test(s), `${f} still references the contact form`).toBe(false);
    }
  }
  expect(statSync('api/contact.ts', { throwIfNoEntry: false }), 'api/contact.ts still exists').toBeUndefined();
});
