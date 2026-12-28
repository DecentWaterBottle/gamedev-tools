import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { searchTags } from '../../packages/ui/src/searchTags.ts';

export default defineConfig(({ mode }) =>
  mode === 'artifact'
    ? {
        // One HTML file with everything inside, to publish as a Claude artifact.
        plugins: [react(), viteSingleFile()],
        build: { outDir: 'dist-artifact' },
      }
    : {
        base: '/loot-tables/',
        // The landing page's dev server passes /loot-tables/ on to this port.
        server: { port: 5177, strictPort: true },
        plugins: [react(), searchTags('loot-tables')],
        build: { license: { fileName: 'licences.md' } },
      },
);
