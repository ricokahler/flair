import react from '@vitejs/plugin-react';
import flair from 'flair/vite';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [flair(), react()] });
