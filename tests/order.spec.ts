import { test, expect } from '@playwright/test';
import { desktopContext, mobileContext, enterGate } from './helpers';

test.describe('section order and keyboard navigation', () => {
  for (const lang of ['en', 'es'] as const) {
    for (const mobile of [false, true]) {
      const tag = `${lang} ${mobile ? 'mobile' : 'desktop'}`;
      test(tag, async ({ browser, baseURL }) => {
        const ctx = mobile ? await mobileContext(browser) : await desktopContext(browser);
        await ctx.addInitScript((l) => {
          localStorage.setItem('lang', l);
          window.__log = [];
          document.addEventListener('sfx', (e) => window.__log.push((e as CustomEvent).detail));
        }, lang);
        const p = await ctx.newPage();
        await p.goto((baseURL!.endsWith('/') ? baseURL! : baseURL! + '/') + (lang === 'es' ? 'es/' : ''));
        await enterGate(p, mobile);

        const r = await p.evaluate(() => ({
          sections: [...document.querySelectorAll('main section[id]')].map((s) => s.id),
          heads: [...document.querySelectorAll('main section[data-section] .shead')].map((h) =>
            (h.textContent || '').replace(/\s+/g, ' ').trim(),
          ),
          ws: [...document.querySelectorAll('.ws')].map(
            (a) => (a.textContent || '').replace(/\s+/g, ' ').trim() + '→' + a.getAttribute('href'),
          ),
          hints: [...document.querySelectorAll('.hint[data-ws]')].map(
            (a) => (a.textContent || '').replace(/\s+/g, ' ').trim() + '→' + a.getAttribute('href'),
          ),
          keys: document.querySelector('.foot__keys')?.textContent?.replace(/\s+/g, ' ').trim(),
          hero: [...document.querySelectorAll('.hero .btn')].map((a) => a.getAttribute('href')),
        }));
        expect(r.sections, `${tag}: section order`).toEqual(['top', 'projects', 'about', 'skills', 'contact']);
        expect(r.heads.length === 4 && r.heads.every((h, i) => h.includes(`[${i + 1}]`)), JSON.stringify(r.heads)).toBe(true);
        expect(r.ws.map((x) => x.split('→')[1]).join()).toBe('#projects,#about,#skills,#contact');
        expect(r.ws.every((x, i) => x.startsWith(String(i + 1))), JSON.stringify(r.ws)).toBe(true);
        expect(r.hints.map((x) => x.split('→')[1]).join()).toBe('#projects,#about,#skills,#contact');
        expect(
          /\[1\] (projects|proyectos) \[2\] (about|sobre mí) \[3\] (skills|habilidades) \[4\] (contact|contacto)/.test(
            r.keys || '',
          ),
          r.keys,
        ).toBe(true);
        expect(r.hero.join()).toBe('#projects,#contact');

        if (!mobile) {
          for (const [k, id] of [
            ['1', 'projects'],
            ['2', 'about'],
            ['3', 'skills'],
            ['4', 'contact'],
          ] as const) {
            await p.keyboard.press(k);
            await p.waitForTimeout(1300);
            const st = await p.evaluate(() => {
              const r = document.querySelector(location.hash)!.getBoundingClientRect();
              return {
                hash: location.hash,
                active: document.querySelector('.ws.is-active')?.getAttribute('href'),
                top: Math.round(r.top),
                bottom: Math.round(r.bottom),
                vh: innerHeight,
                atEnd: Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2,
              };
            });
            // The last section (contact, now short without the message form) cannot always reach the top:
            // it is fine if the page is scrolled to the end and the whole section is on screen.
            const placed = Math.abs(st.top) < 120 || (id === 'contact' && st.atEnd && st.top >= 0 && st.bottom <= st.vh);
            expect(st.hash === '#' + id && st.active === '#' + id && placed, `${tag}: key ${k} ${JSON.stringify(st)}`).toBe(true);
          }
          await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
          await p.waitForTimeout(500);
          await p.locator('.hero .btn--primary').click();
          await p.waitForTimeout(1300);
          expect(
            await p.evaluate(() => Math.abs(document.getElementById('projects')!.getBoundingClientRect().top) < 120),
          ).toBe(true);
        } else {
          await p.locator('.ws[data-ws=projects]').tap();
          await p.waitForTimeout(1300);
          const st = await p.evaluate(() => ({
            hash: location.hash,
            top: Math.round(document.getElementById('projects')!.getBoundingClientRect().top),
          }));
          expect(st.hash === '#projects' && Math.abs(st.top) < 160, JSON.stringify(st)).toBe(true);
        }

        await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await p.waitForTimeout(500);
        await p.evaluate(async () => {
          window.__log.length = 0;
          window.__locks = [];
          const io = new IntersectionObserver(
            (es) => es.forEach((e) => e.isIntersecting && window.__locks!.push(e.target.id)),
            { rootMargin: '-45% 0px -50% 0px' },
          );
          ['projects', 'about', 'skills', 'contact'].forEach((id) => io.observe(document.getElementById(id)!));
          window.dispatchEvent(new Event('wheel'));
          for (let y = 0; y < document.body.scrollHeight; y += 120) {
            scrollTo({ top: y, behavior: 'instant' });
            await new Promise((r) => setTimeout(r, 90));
          }
        });
        await p.waitForTimeout(400);
        const lr = await p.evaluate(() => ({
          locks: window.__log.filter((x) => x === 'lock').length,
          order: [...new Set(window.__locks)],
        }));
        expect(lr.locks >= 4 && lr.order.join() === 'projects,about,skills,contact', JSON.stringify(lr)).toBe(true);
        await ctx.close();
      });
    }
  }
});
