// Kept at /sitemap.xml (same URL Hashnode used) so existing Search Console entries keep working.
import { site, series } from '../data/site';
import { getPosts, getPages, postSlug, tagSlug } from '../lib';

export async function GET() {
  const posts = await getPosts();
  const pages = await getPages();
  const tags = new Set(posts.flatMap((p) => p.data.tags.map(tagSlug)));
  const urls: { loc: string; lastmod?: Date }[] = [
    { loc: '', lastmod: posts[0]?.data.date },
    ...posts.map((p) => ({ loc: `/${postSlug(p)}`, lastmod: p.data.updated ?? p.data.date })),
    ...pages.map((p) => ({ loc: `/${p.data.slug ?? p.id}` })),
    ...series.map((s) => ({ loc: `/series/${s.slug}` })),
    ...[...tags].map((t) => ({ loc: `/tag/${t}` })),
    { loc: '/archive' },
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((u) => `  <url><loc>${site.url}${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod.toISOString()}</lastmod>` : ''}</url>`)
  .join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
