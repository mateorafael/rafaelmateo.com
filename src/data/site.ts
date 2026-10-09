// Migrated from the Hashnode publication "rafaelmateo.com" (exported 2026-10-09).
export const site = {
  url: 'https://rafaelmateo.com',
  title: 'Rafael Mateo',
  description:
    'Into Computer Science and Art, and much more.\nYour labor makes or breaks you.',
  language: 'en',
  logo: '/images/hashnode/logo.webp',
  ogImage: '/images/hashnode/og-image.jpg',
  hero: '/images/hashnode/og-image.webp',
  author: {
    name: 'Rafael Mateo',
    avatar: '/images/hashnode/avatar.webp',
    bio: 'B.S. and M.S. in Computer Science. Open to remote U.S. positions.',
    twitterHandle: '@rafaelmateo_com',
  },
  social: [
    { label: 'X', url: 'https://x.com/rafaelmateo_com' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/rafael-mateo-b7bb1a39b/' },
    { label: 'YouTube', url: 'https://www.youtube.com/channel/UCzqvKST2pIwLUTGgt4cbNIA' },
  ],
};

export type Series = { slug: string; name: string; description: string; cover: string };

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

// Same order as the Hashnode navbar.
export const nav = [
  { label: 'Computer Science', href: '/series/computer-science-and-tools' },
  { label: 'The Logical Bible', href: '/series/the-logical-bible' },
];
