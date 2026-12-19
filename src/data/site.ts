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
  // No public email and no message form on purpose. Contact is the WhatsApp chat button plus GitHub and X.
  // Verified WhatsApp link (restored from before commit 5dcab23); the number is never rendered as visible text.
  // The prefilled greeting per language is contact.whatsappHref in src/i18n/dict.ts.
  whatsapp: 'https://wa.me/18495818823',
  social: [
    { id: 'github', label: 'GitHub', handle: 'github.com/mateorafael', url: 'https://github.com/mateorafael' },
    { id: 'x', label: 'X', handle: '@rafaelmateo', url: 'https://x.com/rafaelmateo' },
  ],
};
