import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) =>
  mode === 'artifact'
    ? {
        // One HTML file with everything inside, to publish as a Claude artifact.
        plugins: [react(), viteSingleFile()],
        build: { outDir: 'dist-artifact' },
      }
    : {
        base: '/weapon-lab/',
        // The landing page's dev server passes /weapon-lab/ on to this port.
        server: { port: 5174, strictPort: true },
        plugins: [react()],
        build: { license: { fileName: 'licences.md' } },
      },
);
