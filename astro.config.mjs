import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://rafaelmateo.com',
  output: 'static',
  // Hashnode served posts at /<slug> with no trailing slash; keep that.
  trailingSlash: 'never',
  build: { format: 'file' },
  markdown: {
    shikiConfig: { theme: 'github-light' },
  },
});
