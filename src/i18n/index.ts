import { dict, type Dict, type Lang } from './dict';
import { projects } from '../data/projects';
import { clients } from '../data/clients';

/** Full dictionary for one language, with project copy merged in. */
export function getDict(lang: Lang) {
  const items: Record<string, { name: string; summary: string; description: string; logoAlt: string }> = {};
  for (const p of projects) {
    items[p.id] = { name: p.name, summary: p.summary[lang], description: p.description[lang], logoAlt: (p.image ?? p.logo)?.alt[lang] ?? p.name };
  }
  const clientItems: Record<string, { name: string; summary: string; description: string; logoAlt: string }> = {};
  for (const c of clients) {
    clientItems[c.id] = { name: c.name, summary: c.summary[lang], description: c.description[lang], logoAlt: c.logo?.alt[lang] ?? c.name };
  }
  return { ...(dict[lang] as Dict), projects: { ...dict[lang].projects, items }, clients: { ...dict[lang].clients, items: clientItems } };
}

/** Look up a dotted key ("hero.tagline", "skills.groups.ai.items.0"). Throws at build time on typos. */
export function t(lang: Lang, key: string): string {
  const v = key.split('.').reduce<any>((o, k) => (o == null ? o : o[k]), getDict(lang));
  if (typeof v !== 'string') throw new Error(`i18n: missing key "${key}" for "${lang}"`);
  return v;
}

/** Language of the page currently being rendered (each URL server-renders its own language). */
export const pageLang = (astro: { locals: App.Locals }): Lang => astro.locals.lang ?? 'en';

/**
 * Build-time translator for components: `const tr = useT(Astro)` then `tr('hero.tagline')`.
 * Renders the page's language into the HTML; elements also carry data-i18n so the client
 * can switch instantly without a reload.
 */
export const useT = (astro: { locals: App.Locals }) => {
  const lang = pageLang(astro);
  return (key: string) => t(lang, key);
};
