import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { BRAND_NAME, REPO_URL, SITE_URL } from '../../packages/ui/src/brand.ts';
import { searchTags } from '../../packages/ui/src/searchTags.ts';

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
    searchTags(),
  ],
  server: {
    port: 5173,
    strictPort: true,
    // Each tool has its own dev server. This puts them on one address, like the real site.
    proxy: {
      '/weapon-lab/': { target: 'http://localhost:5174', ws: true },
      '/scope-cutter/': { target: 'http://localhost:5175', ws: true },
      '/economy-sim/': { target: 'http://localhost:5178', ws: true },
      '/loot-tables/': { target: 'http://localhost:5177', ws: true },
    },
  },
  build: {
    rolldownOptions: {
      input: ['index.html', '404.html'].map((page) => resolve(import.meta.dirname, page)),
    },
  },
});
