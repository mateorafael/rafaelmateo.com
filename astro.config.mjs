import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://rafaelmateo.com',
  output: 'static',
  // /es/ is a folder (es/index.html); Vercel adds the trailing slash (vercel.json).
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
