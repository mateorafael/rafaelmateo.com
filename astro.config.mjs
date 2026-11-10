import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://rafaelmateo.com',
  output: 'static',
  // /es/ is a folder (es/index.html); Vercel adds the trailing slash (vercel.json).
  trailingSlash: 'ignore',
  // Keep HTML-aware whitespace compression (Astro 7 defaults to 'jsx',
  // which can drop spaces between inline elements and change the layout).
  compressHTML: true,
  build: { format: 'directory' },
});
