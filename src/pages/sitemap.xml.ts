/**
 * /sitemap.xml: both language versions of the home page, with hreflang
 * alternates and a lastmod date (the build date).
 */
import { site } from '../data/site';

export function GET() {
  const lastmod = new Date().toISOString().slice(0, 10);
  const en = `${site.url}/`, es = `${site.url}/es/`;
  const alts = `
    <xhtml:link rel="alternate" hreflang="en" href="${en}"/>
    <xhtml:link rel="alternate" hreflang="es" href="${es}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${en}"/>`;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${en}</loc>
    <lastmod>${lastmod}</lastmod>${alts}
  </url>
  <url>
    <loc>${es}</loc>
    <lastmod>${lastmod}</lastmod>${alts}
  </url>
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
