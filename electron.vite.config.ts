import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';
import { contentSecurityPolicy } from './tools/content-security-policy';

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    // Inlined files would need a looser Content Security Policy.
    build: { assetsInlineLimit: 0 },
    plugins: [react(), contentSecurityPolicy()],
  },
});
