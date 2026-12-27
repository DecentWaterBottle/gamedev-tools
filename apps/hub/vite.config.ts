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
  build: {
    rolldownOptions: {
      input: ['index.html', '404.html'].map((page) => resolve(import.meta.dirname, page)),
    },
  },
});
