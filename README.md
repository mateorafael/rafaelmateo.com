# rafaelmateo.com

Personal site of Rafael Mateo — a static [Astro](https://astro.build) site, migrated from Hashnode.
No server, no database, no Hashnode CDN dependency: everything (including images) lives in this repo.

## Develop

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # outputs static files to dist/
npm run preview   # serve dist/ locally
```

Requires Node 20.3+.

## Add a post

1. Copy `src/content/posts/example-post.md` to `src/content/posts/<slug>.md`.
   The file name becomes the URL: `https://rafaelmateo.com/<slug>` (or set `slug:` in the front matter).
2. Edit the front matter:

   ```yaml
   ---
   title: "My post"
   date: 2026-10-20
   brief: "Short summary for cards, RSS and meta description."
   cover: /images/posts/my-post/cover.webp   # optional
   tags: [computer-science]                  # optional, creates /tag/<tag>
   series: computer-science-and-tools        # optional: computer-science-and-tools | the-logical-bible
   draft: false
   ---
   ```

3. Put images in `public/images/posts/<slug>/` and reference them as `/images/posts/<slug>/file.webp`.
4. Commit and push to `main`; Vercel rebuilds automatically.

Files whose names start with `_`, and posts with `draft: true`, are not published.

Static pages (e.g. an About page) go in `src/content/pages/<slug>.md` (see `example-page.md`) and render at `/<slug>`.
Add them to `nav` in `src/data/site.ts` to show them in the header.

## Site settings

Title, description, author, social links, series and navigation live in `src/data/site.ts`.
Styles are in `src/styles/global.css`.

## What's generated

| URL | Source |
| --- | --- |
| `/` | latest posts + series |
| `/<slug>` | posts and static pages (same paths Hashnode used) |
| `/series/<slug>` | series pages (same paths as Hashnode) |
| `/tag/<tag>` | tag pages |
| `/archive` | all posts |
| `/rss.xml` | RSS feed (same URL as Hashnode) |
| `/sitemap.xml` | sitemap (same URL as Hashnode) |
| `/robots.txt` | robots |

## Deploy (Vercel Hobby)

Import the repo in Vercel; it detects Astro. Build command `npm run build`, output directory `dist`
(also pinned in `vercel.json`, which adds clean URLs and redirects for Hashnode-only paths like `/newsletter`).
Then add `rafaelmateo.com` and `www.rafaelmateo.com` as domains in Vercel and update DNS (replace the
`hashnode.network` CNAME) when ready.

## Hashnode export

`hashnode-export/` holds the raw data captured during the migration (publication settings, series,
image URL mapping, original RSS/sitemap). At export time (2026-10-09) the publication had **0 published posts
and 0 static pages**; only the publication settings, two series, author info and images were migrated.
