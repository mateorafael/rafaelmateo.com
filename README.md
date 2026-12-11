# rafaelmateo.com

Personal site of Rafael Mateo (engineer at Cybermoon S.R.L., a software company): a single-page portfolio with a cyber / terminal / pixel / Japanese look and an email intake form,
built as a static [Astro](https://astro.build) site. No UI framework. The only runtime JS is one small
bundled script plus two inline snippets (i18n and the pre-paint language check). Fonts are self-hosted. The Matrix rain is a
hand-rolled `<canvas>`.

## Run / build / deploy

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview   # serve dist/ locally
npm run check     # astro check (TypeScript, including .astro files)
npm test          # Playwright tests (builds and previews dist/ unless a server is already up)
npm run format    # Prettier (optional; not run automatically)
```

Requires Node 22.12 or later (see `.nvmrc`).

**Deploy:** Vercel project `rafaelmateo-com` (settings pinned in `vercel.json`: Astro, `npm run build`, `dist/`,
clean URLs, trailing slashes (`/es/`; Vercel adds the slash first, which is why redirect sources end in `{/}?`), and 308 redirects to `/` for old blog paths: `/archive`, `/rss.xml`, `/feed`, `/series/*`, `/tag/*`,
`/newsletter`, etc.).
- Push to `main` → **production** (rafaelmateo.com).
- Push any other branch → preview deployment. Use this to review changes first.

GitHub Actions (`.github/workflows/ci.yml`) runs `npm ci`, `astro check`, the build and the Playwright tests on every push and pull request. It does not deploy; Vercel handles previews and production.

## Where things live

| What | File |
| --- | --- |
| All UI copy, EN + ES | `src/i18n/dict.ts` |
| Projects (cards in `~/projects`) | `src/data/projects.ts` |
| Contact intake form (markup, texts) | `src/components/home/Contact.astro`, `contact.*` in `src/i18n/dict.ts`; behaviour `initContactForm` in `src/scripts/home.ts` |
| Contact email endpoint (Vercel Function) | `api/contact.ts` |
| Matrix spoon (hold to bend) | `src/scripts/spoon.ts`, markup in `src/components/home/Spoon.astro` (above Projects) |
| Site settings, social links (GitHub, X), SEO defaults | `src/data/site.ts` |
| Home page (head, SEO meta, JSON-LD, i18n script) | `src/components/HomePage.astro`, rendered by `src/pages/index.astro` (EN, `/`) and `src/pages/es/index.astro` (ES, `/es/`) |
| Home page sections | `src/components/home/*.astro` |
| Shared carousel and click-to-reveal card | `src/components/home/Carousel.astro`, `ProductCard.astro` |
| Shared card types | `src/data/types.ts` |
| Client behaviour (rain, intro gate, music, decode, keys, cards, carousels) | `src/scripts/home.ts` |
| Playwright tests | `tests/`, config in `playwright.config.ts` |
| CI (check, build, test; no deploy) | `.github/workflows/ci.yml` |
| Background music | `public/audio/bgm.ogg` (Opus 96 kbps) + `bgm.m4a` (AAC 112 kbps fallback), loudness-normalized to -16 LUFS |
| Fonts (self-hosted woff2) | `public/fonts/`, declared in `src/styles/fonts.css`, preloaded in `src/components/Head.astro` |
| Styles | `src/styles/tokens.css` (colors/fonts), `home.css` (home; the 404 page has its own small inline styles) |
| Processed images | `public/img/` (photo `rafael-mateo-*` AVIF/WebP/JPG headshot; DoctoresRD logo; Meta Analyze Papers transparent wordmark `meta-analyze-papers-logo` AVIF/WebP/PNG; HeartCORE key art `heartcore-*` AVIF/WebP 560+1168, JPG 800) |
| OG image / favicons / manifest | `public/og-image.png`, `public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512*.png`, `site.webmanifest` |

## Testing and CI

Playwright tests live in `tests/` and cover language detection, section order and keyboard shortcuts,
the Projects carousel (including the HeartCORE and Meta Analyze Papers cards), synthesized sound
effects, typewriter text hover, mobile audio unlock, the footer rabbit, and Trinity's motorcycle on the `[2] ~/ABOUT` rule. They expect a built site
served by `astro preview` (the Playwright config starts that server, and builds first when you are
not already running one).

```bash
npm run check
npm run build
npm test
```

`.github/workflows/ci.yml` runs the same three steps on every push and pull request, on Node 22.12,
and does not deploy.

There is no ESLint config. The current `eslint-plugin-astro` line requires ESLint 10, which (along
with `typescript-eslint` 8.72) pulls in a moderate `minimatch` advisory, so linting was left out to
keep `npm audit` at zero. Prettier is available as `npm run format` if you want to format a change;
it is not applied automatically, so existing files are not mass-rewritten.

## Contact

There is no public email address anywhere on the site (page, JSON-LD, client JS) on purpose, and no
WhatsApp link. The Contact section lists GitHub and X and has an intake form (name, email, optional
company or project, message). The form posts JSON to `/api/contact` (`api/contact.ts`, a Vercel Function), which
emails Rafael through [Resend](https://resend.com) (free plan) with `reply_to` set to the visitor.
Protections: a hidden honeypot field (bots that fill it are answered "ok" and dropped), same-site Origin
check, length limits and a one-line subject. The form shows sending / sent / error states in EN and ES.

Vercel project environment variables:

| Variable | Needed | What it is |
| --- | --- | --- |
| `RESEND_API_KEY` | yes | Resend API key. Until it is set the endpoint answers 503 and the form shows its error message. |
| `CONTACT_TO` | no | Destination inbox (defaults to the one in `api/contact.ts`). |
| `CONTACT_FROM` | no | Sender. Default is Resend's shared test sender `onboarding@resend.dev`, which only delivers to the address the Resend account was created with (that is the intended inbox). Use a verified domain to change it. |

Tests: `tests/contact-form.spec.ts` (the form, with the endpoint mocked) and `tests/contact-api.spec.ts`
(the function itself, with Resend mocked).

## Edit translations

Open `src/i18n/dict.ts`. `en` and `es` have the same shape, and TypeScript fails the build if a key is
missing from `es`. Each language is a real static page: `/` (English, `<html lang="en">`) and `/es/`
(Spanish, `<html lang="es">`), each fully server-rendered in its own language with its own title,
description, canonical and `hreflang` alternates. Components get the page language from
`Astro.locals.lang` via `useT(Astro)` and tag each element with `data-i18n="section.key"`.

The EN/ES buttons are real links to `/` and `/es/` (crawlers and new tabs get the server-rendered page).
A plain click switches instantly in place (no reload, the intro gate isn't shown again), updates the URL
with `history.pushState`, the canonical and `<html lang>`, and saves the choice in `localStorage`
(`langChoice`). Back/forward re-apply the language of the URL. A saved choice wins on later visits; on a first
visit to `/` a Spanish browser (`es*`) switches to Spanish client-side. Nothing ever redirects on the
server, so bots always see the page for the URL they asked for.

- Text: `<span data-i18n="hero.tagline">{tr('hero.tagline')}</span>`
- Attributes: `data-i18n-attr="alt:a11y.headshotAlt;aria-label:a11y.close"`
- Japanese decorative text (`jp` in the same file) is the same in both languages on purpose.

## Add a project

Add one object to the `projects` array in `src/data/projects.ts`:

```ts
{
  id: 'my-app',                 // also used in the window title (~/projects/my-app)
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

Optional fields:

- `image` instead of `logo` for full-bleed key art (cover crop):
  `{ avif: [['/img/x-560.avif', 560], ['/img/x-1168.avif', 1168]], webp: [...], jpg: '/img/x-800.jpg', width, height, focus: '50% 78%', alt: { en, es } }`.
  It is lazy-loaded, with a steel frame plus a faint accent grade and scanlines on top.
- `status: 'in-development'` adds the blinking pixel `IN DEVELOPMENT` / `EN DESARROLLO` badge next to the name.
- `inspiredBy: ['…']` adds an "inspired by" tag row in the open panel.
- `accent2` is a lighter tone of `accent` used for hover text and the hint. Every product colour (border, glow,
  badge, buttons) comes from `--accent` / `--accent-rgb` / `--accent-2`.
- When there is no `liveUrl`, the panel shows a disabled `[ coming soon ]` / `[ próximamente ]` instead of links.
  Leave `tech: []` and omit `githubUrl` when there's no public repo (HeartCORE does this).

- `logo.avif` (optional) is served before the WebP; `logo.plate` (optional) is a CSS background for the plate
  behind a transparent logo (brand colour).
- `onAccent` / `onAccent2` set the text colour on the accent button and on its hover (default white), for light
  `accent2` tones.
- `githubUrl` is optional: leave it out until a repo exists and no GitHub link is shown.

DoctoresRD is described as an EMR (electronic medical record) and telehealth app first; doctor lookup and online booking are a small secondary feature (EN and ES copy in `src/data/projects.ts`, the JSON-LD `SoftwareApplication` reuses its `summary`).

Current order: DoctoresRD, Meta Analyze Papers (forest green `#2f6b4f` + cream; the cream wordmark was
lifted off its green background into a transparent logo and sits on a CSS forest-green plate), CajitaRD
(a Dominican POS; terracotta `#c45c26` + cream), HeartCORE (a game in development; crimson `#c1121f`
with steel). Live products come before the in-development game.

Put a transparent logo (WebP + PNG fallback) or the key-art set in `public/img/`. Projects show in a horizontal carousel
(scroll-snap, swipe, ◀/▶ buttons, ←/→ when the track is focused, dots plus a `[n/total]` indicator). When every
card fits on screen, the controls hide themselves, so nothing needs configuring as the list grows. The text is merged into the i18n dictionary
automatically, so the language switch covers it too.

## Language detection

`/` is English and `/es/` Spanish, both fully static (crawlers see both, with hreflang; no server redirects). An inline
script in `<head>` runs before first paint: on `/` only, it picks Spanish when the explicit choice saved under
`localStorage.langChoice` is `es`, or, with no saved choice, when the first recognised entry of `navigator.languages`
is Spanish; everything else stays on `/`. `/es/` always shows Spanish. Only a click on the EN/ES toggle saves
`langChoice`; auto-detection, back/forward and reloads never do. The old `lang` key (which was written on every
language apply, so stale test values stuck) is deleted and ignored.

## Pages

The site is a single page in two languages. The build outputs only `index.html`, `es/index.html`,
`404.html`, `robots.txt` and `sitemap.xml` (both URLs with `xhtml:link` hreflang alternates and `lastmod`). The old Hashnode blog system (archive, posts, series, tags, RSS) was
removed; its URLs redirect to the home page (see `vercel.json`).

## SEO

Goal: searching "Rafael Mateo" should surface this site. What's in place:

- Title `Rafael Mateo | Engineer, Analyst & Builder` (ES: `Ingeniero, Analista y Creador`), a description
  naming DoctoresRD, AI, full-stack and math, and a real `<h1>` with "Rafael Mateo".
- Canonical + `hreflang` en / es / x-default on both pages; same alternates in the sitemap.
- JSON-LD `@graph` in `HomePage.astro`: `WebSite`, `ProfilePage` → `Person` (jobTitle,
  knowsAbout, sameAs X + GitHub, photo), `SoftwareApplication` (DoctoresRD; Meta Analyze Papers as
  `ResearchApplication`; CajitaRD as `BusinessApplication`), `worksFor` Cybermoon S.R.L. on the Person, and `VideoGame` (HeartCORE, `creativeWorkStatus: 'In development'`, no url). Education is only mentioned as studying at the City University of New York (CUNY), plus a line about how it shaped his thinking (no major, minor or degree, no `alumniOf`). No email on purpose.
- Open Graph `profile` + Twitter card (`@rafaelmateo`), absolute 1200×630 image.
- Photo files and alt text carry the name (`rafael-mateo-*`).
- **IndexNow:** key file `public/ec14ddd109a7c4f31cf8dc7ac4cc2de6.txt`. After a production deploy run
  `npm run indexnow` to ping Bing/Yandex with `/` and `/es/`.

Keep the name, photo and links consistent with the X (@rafaelmateo) and GitHub (mateorafael) profiles,
and link back to https://rafaelmateo.com from them.

## Fonts

All fonts are self-hosted woff2 files in `public/fonts/` (latin + latin-ext subsets of JetBrains Mono,
Silkscreen and VT323, from Google Fonts), declared in `src/styles/fonts.css`. DotGothic16 is a ~6 KB
subset that only contains the Japanese characters and digits the site uses (the `jp` strings in
`src/i18n/dict.ts`, other Japanese labels, and `rainGlyphs` in `src/data/rain.ts`). If you add new Japanese
text, regenerate it:

1. Collect every character used (all of the above), de-duplicated.
2. Open `https://fonts.googleapis.com/css2?family=DotGothic16&text=<URL-encoded characters>` with a
   modern browser user agent, download the `woff2` URL it returns to `public/fonts/dotgothic16-subset.woff2`.
3. Update the `unicode-range` of the DotGothic16 `@font-face` in `fonts.css` to include the new characters.

## Sound effects

Hovering things plays short synthesized blips (Web Audio API, no audio files), all defined in
`src/scripts/sfx.ts`:

| Hover target | Sound |
| --- | --- |
| Status-bar workspaces, hint bar, brand, footer link | `blip`: short high square chirp |
| Buttons (hero CTAs, contact form button, project links, carousel arrows/dots, EN/ES, music toggle, contact links) | `chirp`: two-tone digital chirp |
| Panels / windows (`.win`: hero, about, experience, education, interests, skills, contact) | `scan`: low filtered-noise sweep + tiny click |
| Project card: DoctoresRD (default) | `glitchBright` (fast square steps + crushed noise); others fall back to `glitchCalm` |
| Project card: Meta Analyze Papers | `glitchPaper` (soft paper shuffle, clean ascending sine arpeggio, small chime) |
| Project card: HeartCORE | `glitchHeavy` (low sine drop, dark noise hit, metallic partials, stepped low square) |
| Skill items, interest tiles, timeline items, tech tags | `tick`: keyboard tick with random pitch |
| Footer rabbit tapped / hovered (dashes off) | `hop` (two quick rising chirps) |
| Product card open / close | `open` (ascending) / `close` (descending) |
| Click/tap on buttons and links | `press` |
| Gate button press / click | `hum` (power-up) / `startup` (layered with the music fade-in) |
| Scrolling (wheel, trackpad, keys, scrollbar) | `scrollTick`: soft detent click, ~8 dB under the hover sounds |
| Scrolling on touch screens | `scrollTickTouch`: brighter detent (2-5 kHz, for phone speakers), ~6 dB louder than `scrollTick` |
| A new section (projects / about / skills / contact) reaches mid-screen | `lock`: tiny double blip |
| Moving the mouse across plain text | `clack` (typewriter key), `thunk` (spacebar, on gaps between words), `ding` (carriage return, moving to another line) |

**Typewriter text hover** (desktop only): on `pointermove` (one check per animation frame),
`document.caretPositionFromPoint` (or `caretRangeFromPoint` in Safari) finds the character under the
pointer, checking that the pointer really is over it. Readable text is anything inside `TEXT_BLOCKS`
(paragraphs, headings, list items, prompts...) that isn't inside `TEXT_EXCLUDE` (links, buttons, tags,
tiles, cards, nav, decorative Japanese, hidden text). A clack plays on each new word, and every
`CLACK_EVERY_CHARS` (3) characters inside long words, capped at `CLACK_MAX_PER_SEC` (14). Entering a gap
between words sometimes thunks (`THUNK_MIN_GAP_MS`), and moving to another line of the same paragraph
dings at most every `DING_MIN_GAP_MS` (1.5 s). Typing waits `CLACK_AFTER_HOVER_MS` (150 ms) after a
panel's scan or any hover sound, stays silent while scrolling, and never stacks with element sounds.


**Scroll ticks** follow the distance scrolled: one tick per `SCROLL_STEP_PX` (75 px; 100 px on touch),
capped at `SCROLL_MAX_PER_SEC` (14/s; 10/s on touch), with slight random pitch and a pitch that rises up to
+25% with scroll speed. The smooth scroll from the 1-5 keys and in-page nav/anchor links is silent
except for the section blip. Hovers caused by content sliding under a still pointer while scrolling
stay silent.

To tweak: edit a function in `SOUNDS` (each returns its length in seconds; per-sound gains are around
0.02-0.08 before `MASTER`), change which selector maps to which sound in `RULES` / `CLICK_RULES`, or scale
everything with `MASTER` (3.6). Everything goes through one SFX bus (`makeBus`) ending in a static
soft-knee peak limiter: linear below -4 dBFS, never above -1 dBFS (`LIMIT_DB`), so raising
`MASTER` can't clip. Throttling lives in `PER_ELEMENT_MS`, `MIN_GAP_MS` and `MAX_PER_SEC`; scroll settings in `SCROLL_*` and `SECTIONS`.

Rules: effects only play while the music is on (entering without sound or turning music off silences
them); the AudioContext is created only after the gate is entered; hover sounds are for fine pointers
only (touch gets the `press` sound on buttons); the innermost item under the pointer wins and moving
back out into its panel is silent; the music ducks ~10% while an effect plays. A pre-click hover on the
gate button can't make sound (browsers block audio before the first gesture), so the hum plays on press
(mouse only; on touch the tap plays `startup`).

**Mobile:** the AudioContext is created and resumed inside the gate tap, and every later gesture (tap,
touchend, pointerup, key) resumes it again if the browser suspended or interrupted it (iOS does this
after tab switches, screen lock and calls), with a 1-sample silent buffer as the iOS unlock. On iOS 17+
`navigator.audioSession.type = 'playback'` keeps the effects audible with the ringer switch on silent;
on older iOS the playing music `<audio>` element does the same job. During touch drags and momentum, a
rAF loop reads `scrollY` in addition to `scroll` events (some mobile browsers fire them sparsely).

## Projects carousel: Matrix transition

The carousel keeps native scroll-snap (swipe, buttons, dots, ←/→, Home/End all just scroll). While the track
is between two snap points, `initCarousel` sets `--ph` / `--amt` on the carousel and adds `.is-fx`: cards tip in 3D
depth, glow and split into magenta / cyan fringes, and a scanline + code-rain sheet sweeps across (CSS under
"Matrix transition" in `home.css`). Project names scramble and decode as they scroll into view. It switches
itself off at rest and with `prefers-reduced-motion`.

## Matrix spoon

`src/scripts/spoon.ts`: a vertical SVG spoon (bowl on top, handle down) whose outline is computed from a bendable 3D spine.
It stands above the Projects section (`Spoon.astro`, a plain block, not a locked section). Press and hold it (mouse, touch,
or Space/Enter): first it shakes harder and harder with a cracking, chromatic shimmer, as if reality resists (about
0.8 s, `data-phase="tension"`); then it breaks into a slow circular bend (`data-phase="orbit"`) that only keeps moving for
as long as it is held. Release stops the circle at once and it springs back upright (`release`, then `idle`). With reduced
motion there is no shake or circle: it shows one clean static bend while held and returns on release.

## Keyboard & accessibility

`1`-`4` jump to projects / about / skills / contact (page order: hero, projects, about, skills, contact). `Esc` closes an open project card. The spoon above Projects bends while you hold Space or Enter on it. Focus rings are
visible on everything. With `prefers-reduced-motion`, the rain is drawn once as a static frame and the
glitch, decode, reveal and gate animations are replaced by quick fades.

## Matrix rain

`startRain()` in `src/scripts/home.ts` picks one of two renderers:

- **Desktop with a mouse** (`(hover: hover) and (pointer: fine)`, width ≥ 760px, no reduced motion):
  an interactive field. Each glyph is blitted from a pre-rendered atlas, so the pointer can push
  nearby glyphs outward (eased repulsion with a little swirl, whitening near the centre, plus a faint
  "lens" of latent glyphs bending around the cursor). Hovering any panel (`.win`, `.card`) lights the
  glyphs just outside its border and sends a bright trace of characters around its outline; the panel
  itself gets a border glow and a one-off title-bar flicker (CSS, mouse only, no lift or cursor change).
  60fps while interacting, 30fps when idle, paused in background tabs. Add `?rainDebug` to the URL to
  expose draw timings on `window.__rainField`.
- **Touch, small screens, reduced motion:** the original lightweight trail renderer (14-22fps,
  static frame under reduced motion), unchanged.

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


## Trinity on her motorcycle

A pixel Trinity rides a dark sportbike end to end along the rule of the `[2] ~/ABOUT` header (sprites in `src/data/trinity.ts`, markup `Trinity.astro` inside `SectionHead`'s rule slot, motion in `src/scripts/trinity.ts`, styles at `.trin*` in `home.css`). The lane is clipped to the rule so she never touches the title, the Japanese label or the windows below; tyres sit on the rule. A crossing takes 9-12 s with a 1.5-4.5 s pause. It is `aria-hidden`, has nothing focusable, moves with transforms only (no layout shift), pauses off screen (IntersectionObserver) and shows a parked static pose with `prefers-reduced-motion: reduce`.
