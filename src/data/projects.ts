/**
 * Projects shown in ~/projects. Adding a project = adding one object to this array.
 *
 * kind:
 *   'company'  → informational card, never clickable (no link, no handler, no hover-lift)
 *   'product'  → collapsed card; click to reveal description, stack and links
 *
 * Text fields are bilingual ({ en, es }) and get merged into the i18n dictionary under
 * `projects.items.<id>.*`, so the language switch updates them too.
 * Only list technologies you have verified (see README → "Projects").
 */
export type L10n = { en: string; es: string };

export type Project = {
  id: string;
  kind: 'company' | 'product';
  name: string;
  /** Logo in /public (prefer a transparent WebP + PNG fallback with the same base name). */
  logo: { webp: string; png: string; width: number; height: number; alt: L10n };
  summary: L10n; // teaser, visible when collapsed
  description: L10n; // revealed on open (always visible for 'company')
  tech: string[];
  githubUrl?: string;
  /** true if the repo is private — the link is still shown but marked as private. */
  githubPrivate?: boolean;
  liveUrl?: string;
  /** Accent color for glows / borders. */
  accent: string;
};

export const projects: Project[] = [
  {
    id: 'mateo-co',
    kind: 'company',
    name: 'Mateo & Co., S.R.L.',
    logo: {
      webp: '/img/mateo-co-wordmark-light.webp',
      png: '/img/mateo-co-wordmark-light.png',
      width: 1200,
      height: 210,
      alt: {
        en: 'Mateo & Co., S.R.L. — Ingeniería en Software wordmark',
        es: 'Logotipo de Mateo & Co., S.R.L. — Ingeniería en Software',
      },
    },
    summary: { en: 'Software engineering company', es: 'Empresa de ingeniería de software' },
    description: {
      en: "Mateo & Co., S.R.L. is simply the company I use to build my projects — and my clients'.",
      es: 'Mateo & Co., S.R.L. es simplemente la empresa que utilizo para desarrollar mis proyectos y los de mis clientes.',
    },
    tech: [],
    accent: '#00ff9c',
  },
  {
    id: 'doctoresrd',
    kind: 'product',
    name: 'DoctoresRD',
    logo: {
      webp: '/img/doctoresrd-logo-dark.webp',
      png: '/img/doctoresrd-logo-dark.png',
      width: 1050,
      height: 231,
      alt: { en: 'DoctoresRD logo', es: 'Logo de DoctoresRD' },
    },
    summary: { en: 'Find a doctor. Book online. Run your practice.', es: 'Encuentra tu médico. Reserva en línea. Gestiona tu consulta.' },
    description: {
      en: "DoctoresRD is a doctor-search and online appointment-booking platform for the Dominican Republic. Patients search by specialty, name or distance from their location, filter by subspecialty, gender and languages spoken, review each doctor's profile (training, offices, languages, schedules) and book an appointment online — no phone calls, no waiting in line. Doctor profiles are reviewed before publishing, with a verified-license (exequátur) badge, and the site is fully bilingual.\n\nBeyond booking, DoctoresRD is also an EMR (electronic medical record): doctors write medical notes and prescriptions in it, and pharmacies and labs can use it too.",
      es: 'DoctoresRD es una plataforma para buscar médicos y reservar citas en línea en la República Dominicana. Los pacientes buscan por especialidad, nombre o cercanía, filtran por subespecialidad, género e idiomas, revisan el perfil de cada médico (formación, consultorios, idiomas y horarios) y reservan su cita en línea, sin llamadas ni filas. Los perfiles son revisados antes de publicarse, con sello de exequátur verificado, y el sitio es totalmente bilingüe.\n\nMás allá de las citas, DoctoresRD también es un expediente clínico electrónico (EMR): los médicos escriben ahí sus notas médicas y recetas, y las farmacias y los laboratorios también pueden usarlo.',
    },
    // Verified from the mateorafael/doctoresrd repo (package.json files, README, railway.toml)
    // and doctoresrd.com response headers (served by Vercel).
    tech: [
      'TypeScript',
      'React',
      'Vite',
      'React Router',
      'Leaflet',
      'Node.js',
      'Express',
      'PostgreSQL',
      'Prisma',
      'Stripe',
      'Google Calendar API',
      'Playwright',
      'Vercel',
      'Railway',
    ],
    githubUrl: 'https://github.com/mateorafael/doctoresrd',
    githubPrivate: true,
    liveUrl: 'https://doctoresrd.com/',
    accent: '#ff4d00',
  },
];
