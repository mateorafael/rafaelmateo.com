/**
 * Single source of truth for every piece of UI copy on the home page.
 *
 * - `en` and `es` must have the same shape (TypeScript enforces it via `Dict`).
 * - Components render the English string at build time and tag the element with
 *   `data-i18n="dot.path"`; the client script swaps text instantly on language change.
 * - Japanese decorative text is NOT here on purpose: it is identical in both languages
 *   and lives in `jp` below.
 * - Project copy lives in `src/data/projects.ts` and is merged under `projects.items.<id>`
 *   by `getDict()`.
 * - Shared card and carousel strings live under `card` and `carousel`.
 */

/** Decorative Japanese text: same in both languages, never main content. */
export const jp = {
  create: '創造',
  math: '数学',
  ai: '人工知能',
  bio: '生物学',
  projects: 'プロジェクト',
  skills: 'スキル',
  contact: '連絡',
  about: '私について',
  path: '道',
  know: '知',
} as const;

const en = {
  meta: {
    title: 'Rafael Mateo | Engineer, Analyst & Builder',
    description:
      'Rafael Mateo is a Dominican-American AI and full-stack engineer with a background in math. He works at Cybermoon S.R.L., a software company, and is the creator of DoctoresRD.',
  },
  a11y: {
    skip: 'Skip to main content',
    langSwitch: 'Language',
    workspaces: 'Sections',
    close: 'Close',
    headshotAlt: 'Rafael Mateo in a dark blazer, arms crossed, against a dark background',
    music: 'Background music',
    musicPlay: 'Play music',
    musicPause: 'Pause music',
    musicOn: 'on',
    musicOff: 'off',
  },
  nav: { projects: 'projects', about: 'about', skills: 'skills', contact: 'contact' },
  boot: {
    l1: '> initializing rafael.os …',
    l2: '> loading modules: math · data · ai · 創造',
    l3: '> mounting ~/projects',
    l4: '> ready.',
  },
  gate: {
    enter: 'Enter the Matrix',
    mute: 'enter without sound',
    unmute: 'enter with sound ♪',
    hint: 'press [enter]',
  },
  hero: {
    prompt: 'whoami',
    tagline: 'Engineer. Analyst. Builder.',
    sub: 'I turn math, data and AI into things that work.',
    ctaProjects: 'View projects',
    ctaContact: 'Get in touch',
    status: 'status: building · open to client projects',
    location: 'Dominican-American',
  },
  hints: {
    keys: 'keys',
    about: 'about',
    skills: 'skills',
    projects: 'projects',
    contact: 'contact',
    lang: 'EN/ES top-right',
  },
  about: {
    title: 'about',
    cmd: 'cat about.md',
    p1: "Hi, I'm Rafael. I live where math, data and software overlap. I like taking a messy problem, finding the structure hiding inside it, and turning that into something that actually works.",
    p2: "Creating things genuinely makes me happy. Building something from nothing and watching it run for the first time is still my favorite feeling in the world, and it never gets old.",
    p3: 'These days I work at Cybermoon S.R.L., a software company with software products like doctoresrd.com.',
    timelineTitle: 'experience',
    timelineCmd: 'git log --career',
    educationTitle: 'education',
    educationCmd: 'cat education.txt',
    education:
      'I studied at the City University of New York (CUNY). There I shaped the way I think and analyze situations. I trained in areas ranging from literature and the arts to mathematics and computing.',
    interestsTitle: 'interests',
    interestsCmd: 'ls ~/interests',
    tickTitle: 'what makes me tick',
  },
  timeline: {
    now: 'now',
    cybermoon: {
      org: 'Cybermoon S.R.L.',
      role: 'Builder',
      desc: 'A software company with software products like doctoresrd.com.',
    },
    spacexai: {
      org: 'SpaceXAI',
      role: 'AI Data Analyst',
      desc: 'Worked with data and evaluation to help improve and train advanced AI models.',
    },
    jabil: {
      org: 'Jabil',
      role: 'Test Engineering',
      desc: 'Worked in test engineering in a manufacturing environment, making sure things worked the way they should.',
    },
    cchmc: {
      org: "Cincinnati Children's Hospital",
      role: 'IS Analyst II',
      desc: 'Worked on information systems in healthcare, supporting the clinical and operational systems care teams relied on.',
    },
    ms: {
      org: 'Morgan Stanley',
      role: 'Analyst',
      desc: 'Worked as an analyst in financial services, where accuracy and clear thinking were part of the job.',
    },
  },
  interests: {
    math: 'Mathematics',
    bio: 'Biological sciences',
    ai: 'Artificial intelligence',
    build: 'Building software & products',
  },
  skills: {
    title: 'skills',
    cmd: 'pkg list --installed',
    footer: 'packages installed · always learning more',
    groups: {
      ai: {
        name: 'AI & Machine Learning',
        items: [
          'LLMs & prompt engineering',
          'RAG (retrieval-augmented generation)',
          'AI agents & tool use',
          'Model evaluation',
          'Fine-tuning basics',
          'ML fundamentals (PyTorch)',
          'AI data quality & annotation',
        ],
      },
      fullstack: {
        name: 'Full-Stack Engineering',
        items: [
          'TypeScript / JavaScript',
          'React',
          'Node.js / Express',
          'Rust',
          'REST APIs',
          'PostgreSQL & Prisma',
          'Auth & payments integrations',
          'Testing with Playwright',
        ],
      },
      math: {
        name: 'Mathematics',
        items: [
          'Linear algebra',
          'Calculus',
          'Probability & statistics',
          'Optimization',
          'Discrete mathematics',
          'Numerical methods',
          'Mathematical modeling',
        ],
      },
      data: {
        name: 'Data',
        items: ['Python', 'SQL', 'Data analysis', 'Data visualization', 'Pipelines / ETL'],
      },
      cloud: {
        name: 'Cloud & DevOps',
        items: ['Vercel', 'Railway', 'Git / GitHub', 'CI/CD', 'Docker'],
      },
      systems: {
        name: 'Systems & Languages',
        items: [
          'Information systems analysis',
          'Healthcare IT',
          'Test engineering',
          'Requirements & process improvement',
          'Technical documentation',
          'English / Spanish (bilingual)',
        ],
      },
    },
  },
  card: {
    open: '[ click to open ]',
    close: '[ esc ] close',
    techLabel: 'stack',
    github: 'GitHub repo',
    githubPrivate: 'private repo',
    live: 'Check it out',
    statusDev: 'IN DEVELOPMENT',
    inspiredLabel: 'inspired by',
    comingSoon: '[ coming soon ]',
  },
  carousel: {
    prev: 'prev',
    next: 'next',
    swipe: '← → or swipe',
  },
  projects: {
    title: 'projects',
    cmd: 'ls -la ~/projects',
    more: 'more coming soon. Always building something.',
    carousel: 'Projects carousel',
    prevLabel: 'Previous projects',
    nextLabel: 'Next projects',
    goTo: 'Go to project',
  },
  contact: {
    title: 'contact',
    intro: 'Got an idea, a project or just want to talk math, data or AI? Send me a message and I will get back to you.',
    form: {
      legend: 'new-message',
      name: 'Name',
      namePh: 'Your name',
      email: 'Email',
      emailPh: 'you@example.com',
      company: 'Company or project (optional)',
      companyPh: 'Where you work or what you are building',
      message: 'Message',
      messagePh: 'Tell me about your idea or project',
      trap: 'Leave this field empty',
      send: 'Send message',
      sending: 'Sending…',
      sent: 'Message sent. Thank you, I will get back to you.',
      error: 'Something went wrong and your message was not sent. Please try again in a moment.',
      errName: 'Please enter your name.',
      errEmail: 'Please enter a valid email address.',
      errMessage: 'Please write a message.',
    },
    spoon: {
      label: 'Matrix spoon. Press and hold to bend it.',
      hint: '# hold to bend it. there is no spoon.',
    },
    response: '# I read everything that lands here.',
  },
  footer: {
    copy: 'Rafael Mateo · Built with ❤ and 創造',
    keys: 'keys: [1] projects [2] about [3] skills [4] contact · [esc] close',
    top: 'back to top',
    rabbit: 'follow the white rabbit.',
  },
};

export type Dict = typeof en;

/** Recursively widen string literal types so `es` must match `en`'s shape. */
type Shape<T> = T extends string ? string : T extends readonly (infer U)[] ? Shape<U>[] : { [K in keyof T]: Shape<T[K]> };

const es: Shape<Dict> = {
  meta: {
    title: 'Rafael Mateo | Ingeniero, Analista y Creador',
    description:
      'Rafael Mateo es un ingeniero de IA y full-stack dominico-americano, con base en matemáticas. Trabaja en Cybermoon S.R.L., una empresa de software, y es el creador de DoctoresRD.',
  },
  a11y: {
    skip: 'Saltar al contenido',
    langSwitch: 'Idioma',
    workspaces: 'Secciones',
    close: 'Cerrar',
    headshotAlt: 'Rafael Mateo con un saco oscuro, los brazos cruzados, sobre un fondo oscuro',
    music: 'Música de fondo',
    musicPlay: 'Reproducir música',
    musicPause: 'Pausar música',
    musicOn: 'on',
    musicOff: 'off',
  },
  nav: { projects: 'proyectos', about: 'sobre mí', skills: 'habilidades', contact: 'contacto' },
  boot: {
    l1: '> iniciando rafael.os …',
    l2: '> cargando módulos: mate · datos · ia · 創造',
    l3: '> montando ~/proyectos',
    l4: '> listo.',
  },
  gate: {
    enter: 'Entrar a la Matrix',
    mute: 'entrar sin sonido',
    unmute: 'entrar con sonido ♪',
    hint: 'pulsa [enter]',
  },
  hero: {
    prompt: 'whoami',
    tagline: 'Ingeniero. Analista. Creador.',
    sub: 'Convierto matemáticas, datos e IA en cosas que funcionan.',
    ctaProjects: 'Ver proyectos',
    ctaContact: 'Hablemos',
    status: 'estado: construyendo · disponible para proyectos de clientes',
    location: 'Dominico-americano',
  },
  hints: {
    keys: 'teclas',
    about: 'sobre mí',
    skills: 'habilidades',
    projects: 'proyectos',
    contact: 'contacto',
    lang: 'EN/ES arriba a la derecha',
  },
  about: {
    title: 'sobre mí',
    cmd: 'cat sobre-mi.md',
    p1: 'Hola, soy Rafael. Me muevo justo donde se cruzan las matemáticas, los datos y el software: me encanta agarrar un problema enredado, encontrarle la estructura que tiene escondida y convertir eso en algo que de verdad funcione.',
    p2: 'Crear cosas me hace genuinamente feliz. Construir algo desde cero y verlo funcionar por primera vez sigue siendo mi sensación favorita en el mundo; nunca pasa de moda.',
    p3: 'Hoy en día trabajo en Cybermoon S.R.L., una empresa de software con productos de software como doctoresrd.com.',
    timelineTitle: 'experiencia',
    timelineCmd: 'git log --carrera',
    educationTitle: 'formación',
    educationCmd: 'cat formacion.txt',
    education:
      'Estudié en la City University of New York (CUNY). Allí forjé la forma en la que pienso y analizo situaciones. Me formé en áreas desde literatura y artes hasta matemáticas y computación.',
    interestsTitle: 'intereses',
    interestsCmd: 'ls ~/intereses',
    tickTitle: 'lo que me mueve',
  },
  timeline: {
    now: 'actual',
    cybermoon: {
      org: 'Cybermoon S.R.L.',
      role: 'Creador',
      desc: 'Una empresa de software con productos de software como doctoresrd.com.',
    },
    spacexai: {
      org: 'SpaceXAI',
      role: 'Analista de Datos de IA',
      desc: 'Trabajé con datos y evaluación para ayudar a mejorar y entrenar modelos avanzados de IA.',
    },
    jabil: {
      org: 'Jabil',
      role: 'Ingeniería de Pruebas',
      desc: 'Trabajé en ingeniería de pruebas en un entorno de manufactura, asegurándome de que todo funcionara como debía.',
    },
    cchmc: {
      org: "Cincinnati Children's Hospital",
      role: 'Analista de Sistemas de Información II',
      desc: 'Trabajé en sistemas de información en salud, dando soporte a los sistemas clínicos y operativos de los que dependían los equipos de atención.',
    },
    ms: {
      org: 'Morgan Stanley',
      role: 'Analista',
      desc: 'Trabajé como analista en servicios financieros, donde la precisión y la claridad eran parte del día a día.',
    },
  },
  interests: {
    math: 'Matemáticas',
    bio: 'Ciencias biológicas',
    ai: 'Inteligencia artificial',
    build: 'Crear software y productos',
  },
  skills: {
    title: 'habilidades',
    cmd: 'pkg list --installed',
    footer: 'paquetes instalados · siempre aprendiendo más',
    groups: {
      ai: {
        name: 'IA y Machine Learning',
        items: [
          'LLMs e ingeniería de prompts',
          'RAG (generación aumentada por recuperación)',
          'Agentes de IA y uso de herramientas',
          'Evaluación de modelos',
          'Fundamentos de fine-tuning',
          'Fundamentos de ML (PyTorch)',
          'Calidad y anotación de datos para IA',
        ],
      },
      fullstack: {
        name: 'Ingeniería Full-Stack',
        items: [
          'TypeScript / JavaScript',
          'React',
          'Node.js / Express',
          'Rust',
          'APIs REST',
          'PostgreSQL y Prisma',
          'Integraciones de autenticación y pagos',
          'Pruebas con Playwright',
        ],
      },
      math: {
        name: 'Matemáticas',
        items: [
          'Álgebra lineal',
          'Cálculo',
          'Probabilidad y estadística',
          'Optimización',
          'Matemática discreta',
          'Métodos numéricos',
          'Modelado matemático',
        ],
      },
      data: {
        name: 'Datos',
        items: ['Python', 'SQL', 'Análisis de datos', 'Visualización de datos', 'Pipelines / ETL'],
      },
      cloud: {
        name: 'Nube y DevOps',
        items: ['Vercel', 'Railway', 'Git / GitHub', 'CI/CD', 'Docker'],
      },
      systems: {
        name: 'Sistemas e Idiomas',
        items: [
          'Análisis de sistemas de información',
          'TI en salud',
          'Ingeniería de pruebas',
          'Requisitos y mejora de procesos',
          'Documentación técnica',
          'Inglés / Español (bilingüe)',
        ],
      },
    },
  },
  card: {
    open: '[ clic para abrir ]',
    close: '[ esc ] cerrar',
    techLabel: 'stack',
    github: 'Repo en GitHub',
    githubPrivate: 'repo privado',
    live: 'Míralo',
    statusDev: 'EN DESARROLLO',
    inspiredLabel: 'inspirado en',
    comingSoon: '[ próximamente ]',
  },
  carousel: {
    prev: 'ant',
    next: 'sig',
    swipe: '← → o desliza',
  },
  projects: {
    title: 'proyectos',
    cmd: 'ls -la ~/proyectos',
    more: 'pronto habrá más; siempre estoy construyendo algo.',
    carousel: 'Carrusel de proyectos',
    prevLabel: 'Proyectos anteriores',
    nextLabel: 'Proyectos siguientes',
    goTo: 'Ir al proyecto',
  },
  contact: {
    title: 'contacto',
    intro: '¿Tienes una idea, un proyecto o simplemente quieres hablar de matemáticas, datos o IA? Envíame un mensaje y te respondo.',
    form: {
      legend: 'nuevo-mensaje',
      name: 'Nombre',
      namePh: 'Tu nombre',
      email: 'Correo electrónico',
      emailPh: 'tu@ejemplo.com',
      company: 'Empresa o proyecto (opcional)',
      companyPh: 'Dónde trabajas o qué estás construyendo',
      message: 'Mensaje',
      messagePh: 'Cuéntame sobre tu idea o proyecto',
      trap: 'Deja este campo vacío',
      send: 'Enviar mensaje',
      sending: 'Enviando…',
      sent: 'Mensaje enviado. Gracias, te respondo.',
      error: 'Algo salió mal y tu mensaje no se envió. Inténtalo de nuevo en un momento.',
      errName: 'Escribe tu nombre.',
      errEmail: 'Escribe un correo electrónico válido.',
      errMessage: 'Escribe un mensaje.',
    },
    spoon: {
      label: 'Cuchara de Matrix. Mantén pulsado para doblarla.',
      hint: '# mantén pulsado para doblarla. no existe la cuchara.',
    },
    response: '# Leo todo lo que llega aquí.',
  },
  footer: {
    copy: 'Rafael Mateo · Hecho con ❤ y 創造',
    keys: 'teclas: [1] proyectos [2] sobre mí [3] habilidades [4] contacto · [esc] cerrar',
    top: 'volver arriba',
    rabbit: 'sigue al conejo blanco.',
  },
};

export const dict = { en, es } as const;
export type Lang = keyof typeof dict;
export const langs: Lang[] = ['en', 'es'];
