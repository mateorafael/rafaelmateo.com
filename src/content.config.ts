import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Files starting with "_" are ignored (handy for drafts/templates).
const posts = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    // URL path: https://rafaelmateo.com/<slug>. Defaults to the file name.
    slug: z.string().optional(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    brief: z.string().optional(),
    cover: z.string().optional(),
    tags: z.array(z.string()).default([]),
    series: z.string().optional(), // series slug from src/data/site.ts
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    canonical: z.string().url().optional(),
    draft: z.boolean().default(false),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    slug: z.string().optional(),
    description: z.string().optional(),
    showInNav: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, pages };
