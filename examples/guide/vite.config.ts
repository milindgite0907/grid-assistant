import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  // GitHub Pages serves a project site from /<repo>/, so the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    // Load the package source directly, so no build step is needed. A real app just installs the package.
    alias: {
      '@fluentui-contrib/react-prompts': fileURLToPath(
        new URL('../../packages/react-prompts/src/index.ts', import.meta.url),
      ),
    },
  },
});
