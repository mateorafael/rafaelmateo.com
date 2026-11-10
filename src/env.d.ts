/** Astro locals: the language of the page currently being rendered. */
/// <reference types="astro/client" />
declare namespace App {
  interface Locals {
    /** Language of the page being rendered (set by HomePage.astro, read by components via useT). */
    lang?: import('./i18n/dict').Lang;
  }
}
