/**
 * Shared shapes for project and client cards (logo, key art, bilingual text, accents).
 * Kept here so Projects, Clients and the shared card component agree on one type.
 */

/** A string in both site languages. */
export type L10n = { en: string; es: string };

/** Logo in /public: WebP + PNG, optional AVIF, optional brand-coloured plate. */
export type Logo = {
  webp: string;
  png: string;
  /** Optional AVIF, served first when present. */
  avif?: string;
  width: number;
  height: number;
  /** CSS background for the plate behind a transparent logo. */
  plate?: string;
  alt: L10n;
};

/** Full-bleed key art: AVIF + WebP srcsets (widths in px) and a JPG fallback. */
export type KeyArt = {
  avif: [string, number][];
  webp: [string, number][];
  jpg: string;
  width: number;
  height: number;
  /** CSS object-position so the cover crop keeps the important part visible. */
  focus?: string;
  alt: L10n;
};

/** Per-card colours, exposed as CSS variables on the article. */
export type Accent = {
  /** Accent for glows and borders, and a lighter variant for small text on dark. */
  accent: string;
  accent2?: string;
  /** Text colour on the accent button (default white) and on its accent2 hover. */
  onAccent?: string;
  onAccent2?: string;
};

/** Hex `#rrggbb` to a comma-separated RGB triple, for `rgba(var(--accent-rgb), …)`. */
export const hexRgb = (hex: string): string =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

/** Inline style string of `--accent`, `--accent-rgb`, `--accent-2`, and optional on-accent colours. */
export const accentVars = (p: Accent): string =>
  `--accent:${p.accent};--accent-rgb:${hexRgb(p.accent)};--accent-2:${p.accent2 ?? p.accent}` +
  (p.onAccent ? `;--on-accent:${p.onAccent}` : '') +
  (p.onAccent2 ? `;--on-accent-2:${p.onAccent2}` : '');
