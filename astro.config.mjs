import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://rafaelmateo.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
});
