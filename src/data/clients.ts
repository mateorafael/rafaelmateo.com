/**
 * Clients shown in ~/clients (Happy Clients). Adding a client = adding one object here.
 *
 * Same card shape as a product in projects.ts: click to reveal, then a live link.
 * Text fields are bilingual and get merged into the i18n dictionary under
 * `clients.items.<id>.*`. Only state facts verified from the client's site
 * or provided by Rafael.
 */
export type L10n = { en: string; es: string };

export type Client = {
  id: string;
  name: string;
  logo?: {
    webp: string;
    png: string;
    avif?: string;
    width: number;
    height: number;
    plate?: string;
    alt: L10n;
  };
  summary: L10n;
  description: L10n;
  liveUrl: string;
  accent: string;
  accent2?: string;
  onAccent?: string;
  onAccent2?: string;
};

export const clients: Client[] = [
  {
    id: 'mala-noche-no',
    name: 'Mala Noche No!',
    logo: {
      webp: '/img/mala-noche-no-logo.webp',
      png: '/img/mala-noche-no-logo.png',
      avif: '/img/mala-noche-no-logo.avif',
      width: 400,
      height: 401,
      plate: '#12100e',
      alt: {
        en: 'Mala Noche No! Bar logo: a circle with a cocktail shaker, drinks and a palm tree',
        es: 'Logo de Mala Noche No! Bar: un círculo con una coctelera, tragos y una palmera',
      },
    },
    summary: {
      en: 'Digital cocktail menu by Rafael · POS: CajitaRD',
      es: 'Carta de cócteles digital, de Rafael · POS: CajitaRD',
    },
    description: {
      en: 'Mala Noche No! is a bar in Santiago, the night in a glass. I built their digital cocktail menu so guests open it on their phone, search for a drink, browse house cocktails, classics, sangrías and frozen, and order at the bar. It is bilingual, and each drink has a photo of how it is served, from La Mala Punch to Paloma Fizz.',
      es: 'Mala Noche No! es un bar en Santiago: la noche, en un vaso. Yo les armé una carta de cócteles digital para abrirla en el celular, buscar un trago, ver los de la casa, los clásicos, las sangrías y los frozen, y pedirlo en la barra. Está en español y en inglés, y cada trago lleva foto de cómo se presenta, desde La Mala Punch hasta el Paloma Fizz.',
    },
    liveUrl: 'https://malanocheno.grok.me/',
    accent: '#e3b23c',
    accent2: '#f3eee4',
    onAccent: '#12100e',
    onAccent2: '#12100e',
  },
];
