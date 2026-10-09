// Site-wide settings (used by SEO tags, RSS, sitemap and the blog/archive layout).
// UI copy for the home page lives in src/i18n/dict.ts.
export const site = {
  url: 'https://rafaelmateo.com',
  title: 'Rafael Mateo',
  /** Full SEO title for the home page. */
  seoTitle: 'Rafael Mateo — Engineer · Analyst · Builder',
  description:
    'Rafael Mateo — engineer, analyst and builder. Founder of Mateo & Co., S.R.L., building websites, web apps and AI integrations for clients. Creator of DoctoresRD.',
  language: 'en',
  ogImage: '/og-image.png',
  author: {
    name: 'Rafael Mateo',
    avatar: '/img/rafael-400.webp',
    bio: 'Founder of Mateo & Co., S.R.L. Engineer, analyst and builder. Studied Applied Mathematics (minor in Computer Science) at the City University of New York (CUNY) Queens College.',
    twitterHandle: '@rafaelmateo_com',
  },
  /** Public contact email (contact section, Say hello mailto, JSON-LD). */
  email: 'rafael@rafaelmateo.com',
  social: [
    { id: 'github', label: 'GitHub', handle: 'github.com/mateorafael', url: 'https://github.com/mateorafael' },
    { id: 'linkedin', label: 'LinkedIn', handle: 'in/rafael-mateo-b7bb1a39b', url: 'https://www.linkedin.com/in/rafael-mateo-b7bb1a39b/' },
    { id: 'x', label: 'X', handle: '@rafaelmateo_com', url: 'https://x.com/rafaelmateo_com' },
    { id: 'youtube', label: 'YouTube', handle: 'youtube.com/channel/UCzqvK…', url: 'https://www.youtube.com/channel/UCzqvKST2pIwLUTGgt4cbNIA' },
  ],
};

export type Series = { slug: string; name: string; description: string; cover: string };

// Blog series carried over from Hashnode (no posts yet). Pages live at /series/<slug>.
export const series: Series[] = [
  {
    slug: 'computer-science-and-tools',
    name: 'Computer Science',
    description:
      'In this series, I dive deep into different topics, tools, and projects in Computer Science.',
    cover: '/images/hashnode/series-computer-science.webp',
  },
  {
    slug: 'the-logical-bible',
    name: 'The Logical Bible',
    description:
      "The Bible isn't just religion; it's the source code of the human condition. 66 books, one map of Order vs Chaos. I'm Rafael Mateo. Welcome to The Logical Bible Series.",
    cover: '/images/hashnode/series-the-logical-bible.webp',
  },
];

// Navigation for the blog/archive layout.
export const nav = [
  { label: 'Archive', href: '/archive' },
  { label: 'Computer Science', href: '/series/computer-science-and-tools' },
  { label: 'The Logical Bible', href: '/series/the-logical-bible' },
];
