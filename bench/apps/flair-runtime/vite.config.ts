import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// No Flair plugin: the flair arm's source, with `flair` injecting at run time.
export default defineConfig({ plugins: [react()] });
