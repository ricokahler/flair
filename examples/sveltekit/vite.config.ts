import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import flair from 'flair/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [flair(), sveltekit({ adapter: adapter() })],
});
