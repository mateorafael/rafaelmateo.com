/**
 * Site-wide settings used by SEO tags, the sitemap, and the contact list.
 * UI copy for the home page lives in src/i18n/dict.ts.
 */
export const site = {
  url: 'https://rafaelmateo.com',
  title: 'Rafael Mateo',
  /** Full SEO title for the home page. */
  seoTitle: 'Rafael Mateo | Engineer, Analyst & Builder',
  description:
    'Rafael Mateo is a Dominican-American AI and full-stack engineer with a background in math. He works at Cybermoon S.R.L., a software company, and is the creator of DoctoresRD.',
  language: 'en',
  ogImage: '/og-image.png',
  author: {
    name: 'Rafael Mateo',
    avatar: '/img/rafael-mateo-400.webp',
    bio: 'Engineer, analyst and builder at Cybermoon S.R.L. Studied at the City University of New York (CUNY).',
    twitterHandle: '@rafaelmateo',
  },
  // No public email on purpose. Contact is the intake form (api/contact.ts), which emails Rafael
  // server-side; the destination address is never in the page or the client bundle.
  social: [
    { id: 'github', label: 'GitHub', handle: 'github.com/mateorafael', url: 'https://github.com/mateorafael' },
    { id: 'x', label: 'X', handle: '@rafaelmateo', url: 'https://x.com/rafaelmateo' },
  ],
};
