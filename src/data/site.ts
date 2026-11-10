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
    'Rafael Mateo is a Dominican-American AI and full-stack engineer with a background in math. He works independently and is the creator of DoctoresRD.',
  language: 'en',
  ogImage: '/og-image.png',
  author: {
    name: 'Rafael Mateo',
    avatar: '/img/rafael-mateo-400.webp',
    bio: 'Independent engineer, analyst and builder. Studied at the City University of New York (CUNY).',
    twitterHandle: '@rafaelmateo',
  },
  // No public email on purpose. Contact is WhatsApp (link in src/i18n/dict.ts, contact.whatsappHref,
  // with a prefilled greeting per language); the number is never rendered as visible text.
  social: [
    { id: 'github', label: 'GitHub', handle: 'github.com/mateorafael', url: 'https://github.com/mateorafael' },
    { id: 'x', label: 'X', handle: '@rafaelmateo', url: 'https://x.com/rafaelmateo' },
  ],
};
