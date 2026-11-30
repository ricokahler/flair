import react from '@vitejs/plugin-react';
import flair from 'flair/vite';
import { defineConfig } from 'vite';

// Relative asset paths, so the built site works from any folder.
export default defineConfig({ base: './', plugins: [flair(), react()] });
