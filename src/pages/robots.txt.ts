/**
 * /robots.txt: allow everything and point at the sitemap.
 */
import { site } from '../data/site';
export function GET() {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
