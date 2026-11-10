/**
 * Build-time i18n helpers. `getDict(lang)` is the full dictionary for one
 * language, with project and client item copy merged in from the data files.
 * Components use `useT(Astro)` so the HTML is server-rendered in the page
 * language; `data-i18n` attributes let the client switch instantly.
 */
import { dict, type Dict, type Lang } from './dict';
import { projects } from '../data/projects';
import { clients } from '../data/clients';

type ItemCopy = { name: string; summary: string; description: string; logoAlt: string };

function itemCopy(
  lang: Lang,
  entry: { id: string; name: string; summary: { en: string; es: string }; description: { en: string; es: string }; logo?: { alt: { en: string; es: string } }; image?: { alt: { en: string; es: string } } },
): ItemCopy {
  return {
    name: entry.name,
    summary: entry.summary[lang],
    description: entry.description[lang],
    logoAlt: (entry.image ?? entry.logo)?.alt[lang] ?? entry.name,
  };
}

/** Full dictionary for one language, with project and client copy merged in. */
export function getDict(lang: Lang) {
  const items: Record<string, ItemCopy> = {};
  for (const p of projects) items[p.id] = itemCopy(lang, p);
  const clientItems: Record<string, ItemCopy> = {};
  for (const c of clients) clientItems[c.id] = itemCopy(lang, c);
  return { ...dict[lang], projects: { ...dict[lang].projects, items }, clients: { ...dict[lang].clients, items: clientItems } } as Dict & {
    projects: Dict['projects'] & { items: Record<string, ItemCopy> };
    clients: Dict['clients'] & { items: Record<string, ItemCopy> };
  };
}

/** Walk a dotted key through a nested object; returns undefined if a segment is missing. */
function lookup(obj: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((o, k) => {
    if (o !== null && typeof o === 'object' && k in o) return (o as Record<string, unknown>)[k];
    return undefined;
  }, obj);
}

/** Look up a dotted key ("hero.tagline", "skills.groups.ai.items.0"). Throws at build time on typos. */
export function t(lang: Lang, key: string): string {
  const v = lookup(getDict(lang), key);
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
