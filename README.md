# rafaelmateo.com

Personal site of Rafael Mateo (founder of Mateo & Co., S.R.L.: websites, web apps and AI integrations for clients): a single-page portfolio with a cyber / terminal / pixel / Japanese look,
built as a static [Astro](https://astro.build) site. No UI framework. The only runtime JS is one small
bundled script plus two inline snippets (i18n and the pre-paint language check). The Matrix rain is a
hand-rolled `<canvas>`.

## Run / build / deploy

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview   # serve dist/ locally
```

Requires Node 20.3+.

**Deploy:** Vercel project `rafaelmateo-com` (settings pinned in `vercel.json`: Astro, `npm run build`, `dist/`,
clean URLs, legacy Hashnode redirects).
- Push to `main` → **production** (rafaelmateo.com).
- Push any other branch → preview deployment. Use this to review changes first.

## Where things live

| What | File |
| --- | --- |
| All UI copy, EN + ES | `src/i18n/dict.ts` |
| Projects (cards in `~/projects`) | `src/data/projects.ts` |
| Site settings, social links (GitHub, X), SEO defaults | `src/data/site.ts` |
| Contact CTA (WhatsApp `wa.me` link + prefilled greeting, EN/ES) | `contact.whatsappHref` in `src/i18n/dict.ts` |
| Home page sections | `src/components/home/*.astro` (assembled in `src/pages/index.astro`) |
| Client behaviour (rain, intro gate, music, decode, keys, cards) | `src/scripts/home.ts` |
| Background music | `public/audio/bgm.ogg` (Opus 96 kbps) + `bgm.m4a` (AAC 112 kbps fallback), loudness-normalized to -16 LUFS |
| Styles | `src/styles/tokens.css` (colors/fonts), `home.css` (home), `global.css` (blog pages) |
| Processed images | `public/img/` (photo `rafael-*` AVIF/WebP/JPG, 2× EDSR upscale with a subtle phosphor duotone; Mateo & Co. wordmark; DoctoresRD logo) |
| OG image / favicons | `public/og-image.png`, `public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png` |

## Contact

There is no public email address anywhere on the site (pages, JSON-LD, RSS) on purpose. The contact
section lists GitHub and X, and its main button opens WhatsApp in a new tab with a short prefilled
greeting in the current language ("Hi Rafael" / "Hola Rafael"). The phone number only lives in the link,
never as visible text.

## Edit translations

Open `src/i18n/dict.ts`. `en` and `es` have the same shape, and TypeScript fails the build if a key is
missing from `es`. Components render the English text at build time and tag the element with
`data-i18n="section.key"`. The inline script in `index.astro` swaps the text with no reload, updates
`<html lang>` and saves the choice in `localStorage` (`lang`). On a first visit the language follows the
browser: `es*` → Spanish, anything else → English.

- Text: `<span data-i18n="hero.tagline">{en('hero.tagline')}</span>`
- Attributes: `data-i18n-attr="alt:a11y.headshotAlt;aria-label:a11y.close"`
- Japanese decorative text (`jp` in the same file) is the same in both languages on purpose.

## Add a project

Add one object to the `projects` array in `src/data/projects.ts`:

```ts
{
  id: 'my-app',                 // also used in the window title (~/projects/my-app)
  kind: 'product',              // 'product' = click to reveal; 'company' = informational, never clickable
  name: 'My App',
  logo: { webp: '/img/my-app.webp', png: '/img/my-app.png', width: 800, height: 200,
          alt: { en: 'My App logo', es: 'Logo de My App' } },
  summary: { en: 'One-line teaser.', es: 'Frase corta.' },
  description: { en: 'Long description…', es: 'Descripción larga…' },
  tech: ['TypeScript', 'React'], // verified technologies only
  githubUrl: 'https://github.com/mateorafael/my-app',
  githubPrivate: false,
  liveUrl: 'https://my-app.com/',
  accent: '#00ff9c',
}
```

Put a transparent logo (WebP + PNG fallback) in `public/img/`. Projects show in a horizontal carousel
(scroll-snap, swipe, ◀/▶ buttons, ←/→ when the track is focused, dots plus a `[n/total]` indicator). When every
card fits on screen, the controls hide themselves, so nothing needs configuring as the list grows. The text is merged into the i18n dictionary
automatically, so the language switch covers it too.

## Writing (markdown posts)

The old Hashnode blog had no posts, so the home page is now the portfolio. The markdown post system
still works:

- Posts: `src/content/posts/<slug>.md` (template: `example-post.md`, `draft: true`) → `/<slug>`
- Pages: `src/content/pages/<slug>.md` → `/<slug>`
- `/archive`, `/series/<slug>`, `/tag/<tag>`, `/rss.xml`, `/sitemap.xml` and `/robots.txt` are generated
  as before. The footer links to the archive.

## Keyboard & accessibility

`1`-`4` jump to about / skills / projects / contact. `Esc` closes an open project card. Focus rings are
visible on everything. With `prefers-reduced-motion`, the rain is drawn once as a static frame and the
glitch, decode, reveal and gate animations are replaced by quick fades.

## Intro gate & music

Every page load opens with a full-screen "Enter the Matrix" overlay (`src/components/home/Gate.astro`,
logic in `initGate`). Browsers block audible autoplay, so that click is what starts the background music
(fade-in to volume 0.35, looped). The gate's rain then falls off screen while the page decodes in (~1.8s).

- It is only an overlay: all content is in the HTML underneath (crawlable), the page behind is `inert`
  until you enter, and without JS the gate never appears.
- Music toggle: status bar, next to EN/ES (`aria-pressed`). The choice is saved in `localStorage`
  (`music` = `on`/`off`). If the visitor paused it, the gate enters silently next time and its small
  link offers "enter with sound" instead of "enter without sound".
- Music pauses while the tab is hidden and resumes when it comes back.
- To swap the track, replace both files in `public/audio/` (keep the names) and redeploy.

## Hashnode export

`hashnode-export/` keeps the raw data from the migration. The old author bio was removed from it on
purpose.
