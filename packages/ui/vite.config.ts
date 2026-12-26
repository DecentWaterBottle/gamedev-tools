import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Only the gallery is built. Tools import the components from source.
export default defineConfig({
  root: 'gallery',
  plugins: [react()],
  build: { outDir: '../dist', emptyOutDir: true },
});
