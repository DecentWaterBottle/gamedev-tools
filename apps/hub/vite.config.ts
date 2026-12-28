import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { BRAND_NAME, REPO_URL, SITE_URL } from '../../packages/ui/src/brand.ts';

export default defineConfig({
  plugins: [
    {
      name: 'brand',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%BRAND%', BRAND_NAME)
          .replaceAll('%REPO%', REPO_URL)
          .replaceAll('%SITE%', SITE_URL),
    },
  ],
  server: {
    port: 5173,
    strictPort: true,
    // Each tool has its own dev server. This puts them on one address, like the real site.
    proxy: {
      '/weapon-lab/': { target: 'http://localhost:5174', ws: true },
      '/scope-cutter/': { target: 'http://localhost:5175', ws: true },
    },
  },
  build: {
    rolldownOptions: {
      input: ['index.html', '404.html'].map((page) => resolve(import.meta.dirname, page)),
    },
  },
});
