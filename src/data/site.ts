// Site-wide settings (used by SEO tags and the sitemap).
// UI copy for the home page lives in src/i18n/dict.ts.
export const site = {
  url: 'https://rafaelmateo.com',
  title: 'Rafael Mateo',
  /** Full SEO title for the home page. */
  seoTitle: 'Rafael Mateo | Engineer · Analyst · Builder',
  description:
    'Rafael Mateo is an engineer, analyst and builder. Founder of Mateo & Co., S.R.L., building websites, web apps and AI integrations for clients. Creator of DoctoresRD.',
  language: 'en',
  ogImage: '/og-image.png',
  author: {
    name: 'Rafael Mateo',
    avatar: '/img/rafael-400.webp',
    bio: 'Founder of Mateo & Co., S.R.L. Engineer, analyst and builder. Studied Applied Mathematics (minor in Computer Science) at the City University of New York (CUNY) Queens College.',
    twitterHandle: '@rafaelmateo',
  },
  // No public email on purpose. Contact is WhatsApp (link in src/i18n/dict.ts, contact.whatsappHref,
  // with a prefilled greeting per language); the number is never rendered as visible text.
  social: [
    { id: 'github', label: 'GitHub', handle: 'github.com/mateorafael', url: 'https://github.com/mateorafael' },
    { id: 'x', label: 'X', handle: '@rafaelmateo', url: 'https://x.com/rafaelmateo' },
  ],
};
