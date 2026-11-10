/**
 * Shared Playwright helpers for the in-repo tests.
 * Init scripts stash an `sfx` event log on `window.__log` so tests can
 * assert which synthesized sounds played, without depending on audio output.
 */
import { type Browser, type BrowserContext, type Page } from '@playwright/test';

export type ViewportKind = 'desktop' | 'mobile';

declare global {
  interface Window {
    __log: unknown[];
    __acCount?: number;
    __acs?: AudioContext[];
    __session?: { type: string };
    __cls?: number;
    __locks?: string[];
  }
}

export function desktopContext(browser: Browser, options: ConstructorParameters<Browser['newContext']>[0] = {}) {
  return browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
}

export function mobileContext(browser: Browser, options: ConstructorParameters<Browser['newContext']>[0] = {}) {
  return browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...options });
}

/** Record `sfx` custom events on window.__log. */
export async function addSfxLog(context: BrowserContext, withTime = false) {
  await context.addInitScript((timed) => {
    window.__log = [];
    document.addEventListener('sfx', (e) => {
      const name = (e as CustomEvent).detail;
      window.__log.push(timed ? [name, Math.round(performance.now())] : name);
    });
  }, withTime);
}

export async function enterGate(page: Page, mobile = false) {
  if (mobile) await page.locator('#gate-enter').tap();
  else await page.locator('#gate-enter').click();
  await page.waitForTimeout(2300);
}

export function takeLog(page: Page) {
  return page.evaluate(() => window.__log.splice(0));
}
