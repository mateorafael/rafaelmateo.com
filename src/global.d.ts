/**
 * Ambient typings for browser APIs and values the client scripts hang off `window`.
 * `webkitAudioContext` and `navigator.audioSession` are real APIs that TypeScript's
 * DOM lib does not yet include; declaring them here keeps the scripts free of `any`.
 */

/** Nested dictionary tree (strings at the leaves) used by the client i18n switch. */
type I18nNode = string | { [key: string]: I18nNode };

interface AudioSession {
  /** iOS 17+ session type. `playback` stays audible with the ringer switch on silent. */
  type: string;
}

interface Navigator {
  audioSession?: AudioSession;
}

interface Window {
  webkitAudioContext?: typeof AudioContext;
  /** Set by the inline script in HomePage.astro; used by the language toggle and popstate. */
  __setLang?: (lang: string, push?: boolean, save?: boolean) => void;
  /** Full EN and ES dictionaries, stashed at build time for instant client switches. */
  __i18n?: Record<string, I18nNode>;
  /** Filled when the rain is started with `?rainDebug` (used by headless checks). */
  __rainField?: {
    debug: { n: number; total: number; max: number };
    readonly state: {
      px: number;
      py: number;
      ps: number;
      bs: number;
      box: string | undefined;
      cols: number;
    };
  };
}

interface CaretPosition {
  readonly offsetNode: Node;
  readonly offset: number;
}

interface Document {
  /** Firefox / standard: character under a point. Safari uses caretRangeFromPoint instead. */
  caretPositionFromPoint?(x: number, y: number): CaretPosition | null;
}
