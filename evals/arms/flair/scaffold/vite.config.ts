import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// `flair` is the reference runtime from the Flair repository until the
// compiled package replaces it. Only the bare specifier is aliased.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: [{ find: /^flair$/, replacement: '{{flair}}' }] },
});
