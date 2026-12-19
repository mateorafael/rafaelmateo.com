import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { desktopContext, mobileContext, enterGate } from './helpers';

/**
 * Contact section: the WhatsApp chat button (verified wa.me link) plus the
 * GitHub and X links. No message form, no /api/contact, no public email.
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
  en: {
    intro: 'Got an idea, a project or just want to talk math, data or AI? Message me on WhatsApp.',
    note: '# I read everything that lands here.',
    label: 'Message me on WhatsApp (opens in a new tab)',
    href: 'https://wa.me/18495818823?text=Hi%20Rafael',
  },
  es: {
    intro: '¿Tienes una idea, un proyecto o simplemente quieres hablar de matemáticas, datos o IA? Escríbeme por WhatsApp.',
    note: '# Leo todo lo que llega aquí.',
    label: 'Escríbeme por WhatsApp (se abre en una pestaña nueva)',
    href: 'https://wa.me/18495818823?text=Hola%20Rafael',
  },
} as const;

for (const lang of ['en', 'es'] as const) {
  for (const kind of ['desktop', 'mobile'] as const) {
    test(`contact: WhatsApp button + GitHub and X, no form (${lang}, ${kind})`, async ({ browser, baseURL }) => {
      const mobile = kind === 'mobile';
      const ctx = await (mobile ? mobileContext(browser) : desktopContext(browser));
      const p = await ctx.newPage();
      await open(p, lang, baseURL!, mobile);

      const html = await p.content();
      expect(await p.locator('form, input, textarea, select').count(), 'form or fields left on the page').toBe(0);
      expect(await p.locator('#contact-form, .cform, [action*="/api/"]').count()).toBe(0);
      expect(/api\/contact|contact-form|cform/i.test(html), '/api/contact or form markup referenced').toBe(false);
      expect(html.includes(EMAIL) || /gmail\.com|mailto:/i.test(html), 'email visible on the page').toBe(false);
      expect(/linkedin|youtube/i.test(html), 'LinkedIn or YouTube on the page').toBe(false);
      expect(/happy clients|clientes felices|mala noche|id="clients"/i.test(html)).toBe(false);
      expect(/mateo\s*(&amp;|&)\s*co/i.test(html)).toBe(false);
      expect(/Cybermoon S\.R\.L\./.test(html)).toBe(true);

      const contact = p.locator('#contact');
      const text = await contact.innerText();
      expect(text).toContain(copy[lang].intro);
      expect(text).toContain(copy[lang].note);
      expect(/849|581|8823/.test(text), 'phone number shown as visible text').toBe(false);

      // WhatsApp chat button: visible, labelled, pointing at the verified wa.me link for this language.
      const wa = contact.locator('.contact__cta a.btn--wa');
      await expect(wa).toHaveCount(1);
      await expect(wa).toBeVisible();
      await expect(wa).toHaveAttribute('href', copy[lang].href);
      await expect(wa).toHaveAttribute('aria-label', copy[lang].label);
      await expect(wa).toHaveAttribute('target', '_blank');
      await expect(wa).toHaveText(/WhatsApp/);
      expect(await wa.locator('svg.pixicon').count(), 'pixel WhatsApp icon').toBe(1);
      const waBox = await wa.boundingBox();
      expect(waBox!.height, 'tap target height').toBeGreaterThanOrEqual(40);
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
        const ls = [...document.querySelectorAll('#contact .contact__list a, #contact .contact__cta a')].map((a) => a.getBoundingClientRect());
        const rabbit = document.querySelector('.foot')?.getBoundingClientRect();
        return {
          inside: ls.every((r) => r.left >= body.left && r.right <= body.right && r.width > 0 && r.height > 0),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          winW: win.width,
          gapToFooter: rabbit ? rabbit.top - win.bottom : null,
        };
      });
      expect(box.inside, JSON.stringify(box)).toBe(true);
      expect(box.overflow, 'horizontal overflow').toBeLessThanOrEqual(0);
      if (box.gapToFooter !== null) expect(box.gapToFooter, 'space between contact and the footer rabbit lane').toBeGreaterThan(0);

      // Switching language in place swaps the prefilled WhatsApp greeting.
      const other = lang === 'en' ? 'es' : 'en';
      await p.locator(`.lang__btn[data-lang="${other}"]`).click();
      await p.waitForTimeout(400);
      await expect(wa).toHaveAttribute('href', copy[other].href);
      await expect(wa).toHaveAttribute('aria-label', copy[other].label);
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
