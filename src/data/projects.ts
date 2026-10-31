/**
 * Projects shown in ~/projects. Adding a project = adding one object to this array.
 *
 * kind:
 *   'company'  → informational card, never clickable (no link, no handler, no hover-lift)
 *   'product'  → collapsed card; click to reveal description, stack and links
 *
 * A card face shows either a `logo` (on a plate) or an `image` (key art, cover-cropped).
 * Optional extras: `status: 'in-development'` (badge on the face), `inspiredBy` (tags row
 * instead of a stack), and without `liveUrl` a disabled "[ coming soon ]" label.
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
  logo?: {
    webp: string;
    png: string;
    /** Optional AVIF (served first). */
    avif?: string;
    width: number;
    height: number;
    /** Optional CSS background for the plate (a brand colour behind a transparent logo). */
    plate?: string;
    alt: L10n;
  };
  /** Key art instead of a logo: AVIF + WebP srcsets (widths in px) and a JPG fallback. */
  image?: {
    avif: [string, number][];
    webp: [string, number][];
    jpg: string;
    width: number;
    height: number;
    /** CSS object-position for the cover crop (keep the important part visible). */
    focus?: string;
    alt: L10n;
  };
  status?: 'in-development';
  /** Shown as an "inspired by" tag row (e.g. when the tech stack isn't public). */
  inspiredBy?: string[];
  summary: L10n; // teaser, visible when collapsed
  description: L10n; // revealed on open (always visible for 'company')
  tech: string[];
  githubUrl?: string;
  /** true if the repo is private; the link is still shown but marked as private. */
  githubPrivate?: boolean;
  liveUrl?: string;
  /** Accent color for glows / borders, and a lighter variant for small text on dark. */
  accent: string;
  accent2?: string;
  /** Text colour on the accent button (default white) and on its accent2 hover (default white). */
  onAccent?: string;
  onAccent2?: string;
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
        en: 'Mateo & Co., S.R.L. Ingeniería en Software wordmark',
        es: 'Logotipo de Mateo & Co., S.R.L., Ingeniería en Software',
      },
    },
    summary: { en: 'Software engineering company', es: 'Empresa de ingeniería de software' },
    description: {
      en: "Mateo & Co., S.R.L. is simply the company I use to build my projects, and my clients' too.",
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
      en: "DoctoresRD is a doctor-search and online appointment-booking platform for the Dominican Republic. Patients search by specialty, name or distance from their location, filter by subspecialty, gender and languages spoken, review each doctor's profile (training, offices, languages, schedules) and book an appointment online. No phone calls, no waiting in line. Doctor profiles are reviewed before publishing, with a verified-license (exequátur) badge, and the site is fully bilingual.\n\nBeyond booking, DoctoresRD is also an EMR (electronic medical record): doctors write medical notes and prescriptions in it, and pharmacies and labs can use it too.",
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
    accent2: '#ff7a3d',
  },
  {
    id: 'meta-analyze-papers',
    kind: 'product',
    name: 'Meta Analyze Papers',
    logo: {
      avif: '/img/meta-analyze-papers-logo.avif',
      webp: '/img/meta-analyze-papers-logo.webp',
      png: '/img/meta-analyze-papers-logo.png',
      width: 719,
      height: 79,
      // the cream wordmark was lifted off its forest-green background; the plate recreates that green
      plate: 'linear-gradient(120deg, #30443a 0%, #263a30 45%, #20332a 100%)',
      alt: {
        en: 'Meta Analyze Papers logo: cream serif wordmark with a small forest-plot glyph on deep forest green',
        es: 'Logo de Meta Analyze Papers: nombre en serif color crema con un pequeño símbolo de forest plot sobre verde bosque',
      },
    },
    summary: {
      en: 'Upload papers. Get a publish-ready meta-analysis.',
      es: 'Sube tus papers. Recibe un metaanálisis listo para publicar.',
    },
    description: {
      en: 'Meta Analyze Papers is an AI-first research synthesizer. Upload your papers and it reads each one, understands it, and checks whether it qualifies for a meta-analysis. Then it evaluates which of 15 statistical methods fit your data, you choose the approach, and a publish-ready meta-analysis paper comes out the other side. From a stack of papers to a finished manuscript, in one flow.',
      es: 'Meta Analyze Papers es un sintetizador de investigación nativo de IA. Subes tus papers y los lee uno por uno, los entiende y verifica si califican para un metaanálisis. Luego evalúa cuáles de 15 métodos estadísticos se ajustan a tus datos, tú eliges el enfoque y del otro lado sale un metaanálisis listo para publicar. De una pila de papers a un manuscrito terminado, en un solo flujo.',
    },
    // Verified from metaanalyzepapers.com itself (no repo under mateorafael on GitHub):
    // React + TanStack Router (bundle, $_TSR hydration), Vite (__vite__mapDeps, /assets/ chunks),
    // Tailwind CSS (v4 banner in the stylesheet), Vercel (server: Vercel header).
    tech: ['React', 'TanStack Router', 'Vite', 'Tailwind CSS', 'Vercel'],
    liveUrl: 'https://metaanalyzepapers.com/',
    accent: '#2f6b4f',
    accent2: '#efe7d3',
    onAccent: '#f5f1e7',
    onAccent2: '#1f3a2d',
  },
  {
    id: 'cajitard',
    kind: 'product',
    name: 'CajitaRD',
    image: {
      avif: [['/img/cajitard-560.avif', 560], ['/img/cajitard-1168.avif', 1168]],
      webp: [['/img/cajitard-560.webp', 560], ['/img/cajitard-1168.webp', 1168]],
      jpg: '/img/cajitard-800.jpg',
      width: 1168,
      height: 784,
      focus: '0% 50%', // mobile crops the sides; anchor left so the icon stays whole
      alt: {
        en: 'CajitaRD: the app icon, a smiling orange cash box, next to a tablet showing a sale with coffee, an empanada and a soda',
        es: 'CajitaRD: el ícono de la app, una cajita naranja sonriente, al lado de una tablet con una venta de café, empanada y refresco',
      },
    },
    summary: {
      en: 'A free Android point of sale for small Dominican businesses.',
      es: 'Un punto de venta gratis para Android, hecho para los negocitos dominicanos.',
    },
    description: {
      en: 'CajitaRD is a free Android POS for colmados, cafeterías, food stands and small shops. Tablet-first, it also works on phones, and it works offline. Products are photos you tap, ITBIS is calculated automatically, and it prints receipts over Bluetooth. It also has reports with PDF and Excel export, cash closing (cuadre de caja), backups and e-CF electronic invoicing (in testing). Built natively in Kotlin and Jetpack Compose, with everything stored on the device in SQLite, a Cloudflare Workers relay with Durable Objects, and updates verified by signature and SHA-256 before installing.',
      es: 'CajitaRD es un punto de venta gratis para Android, para colmados, cafeterías, puestos de comida y tienditas. Está pensado para tablet, también funciona en el celular y trabaja sin internet. Los productos son fotos que tocas, el ITBIS se calcula solo y los recibos salen por una impresora Bluetooth. También trae reportes que puedes sacar en PDF y Excel, cuadre de caja, respaldos y facturación electrónica e-CF (en pruebas). Está hecho nativo en Kotlin y Jetpack Compose, guarda todo en el equipo con SQLite, usa un relay en Cloudflare Workers con Durable Objects, y las actualizaciones se verifican por firma y SHA-256 antes de instalarse.',
    },
    // Stack verified from the app (Gradle, data/AndroidDb.kt, print/EscPos.kt, ecf/Signing.kt, update/UpdateCore.kt, export/) and relay (worker/wrangler.jsonc). Private repos: no links.
    tech: ['Kotlin', 'Jetpack Compose', 'Android', 'SQLite', 'Cloudflare Workers', 'Durable Objects', 'ESC/POS', 'XMLDSig'],
    liveUrl: 'https://cajitard.grok.me/',
    accent: '#0F6E66',
    accent2: '#F2A33A',
    onAccent: '#ffffff',
    onAccent2: '#1d1206',
  },
  {
    id: 'heartcore',
    kind: 'product',
    name: 'HeartCORE',
    image: {
      avif: [['/img/heartcore-560.avif', 560], ['/img/heartcore-1168.avif', 1168]],
      webp: [['/img/heartcore-560.webp', 560], ['/img/heartcore-1168.webp', 1168]],
      jpg: '/img/heartcore-800.jpg',
      width: 1168,
      height: 784,
      focus: '50% 78%', // keeps the title and the cracked heart in frame
      alt: {
        en: 'HeartCORE key art: a scarred, bloodied warrior seen from behind, half his body cybernetic, under storm clouds, with the HeartCORE title and a cracked heart emblem',
        es: 'Arte de HeartCORE: un guerrero con cicatrices y ensangrentado, de espaldas, con medio cuerpo cibernético, bajo nubes de tormenta, con el título HeartCORE y un emblema de corazón agrietado',
      },
    },
    status: 'in-development',
    summary: {
      en: 'A game in development: steel, blood and a human heart.',
      es: 'Un juego en desarrollo: acero, sangre y un corazón humano.',
    },
    description: {
      en: "HeartCORE is a game I'm developing. It draws from God of War, Kingdom Hearts and Terminator, and from the age of AI we're living in, seen through a humanist lens: what's left of our humanity when the machines win? A cyberpunk world gone wrong, with a taste of violence and philosophy.",
      es: 'HeartCORE es un juego que estoy desarrollando. Se inspira en God of War, Kingdom Hearts y Terminator, y en la era de la IA que estamos viviendo, vista desde el humanismo: ¿qué queda de nuestra humanidad cuando ganan las máquinas? Un mundo cyberpunk que salió mal, con un toque de violencia y filosofía.',
    },
    // No public repo or stack yet (checked mateorafael's GitHub repos), so no stack, GitHub or live link.
    tech: [],
    inspiredBy: ['God of War', 'Kingdom Hearts', 'Terminator'],
    accent: '#c1121f',
    accent2: '#ff5a64',
  },
];
