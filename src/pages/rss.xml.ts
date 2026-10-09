import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../data/site';
import { getPosts, postSlug } from '../lib';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: site.title,
    description: site.description,
    site: context.site ?? site.url,
    trailingSlash: false,
    items: posts.map((p) => ({
      title: p.data.title,
      link: `/${postSlug(p)}`,
      pubDate: p.data.date,
      description: p.data.seoDescription ?? p.data.brief,
      categories: p.data.tags,
      author: `${site.email} (${site.author.name})`,
    })),
    customData: `<language>${site.language}</language><managingEditor>${site.email} (${site.author.name})</managingEditor><image><url>${site.url}/apple-touch-icon.png</url><title>${site.title}</title><link>${site.url}</link></image>`,
  });
}
