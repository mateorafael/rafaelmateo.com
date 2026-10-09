// Kept at /sitemap.xml (same URL Hashnode used) so existing Search Console entries keep working.
// The site is a single page now, so the sitemap lists just the home page.
import { site } from '../data/site';

export function GET() {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site.url}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
