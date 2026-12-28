import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';
import { contentSecurityPolicy } from './tools/content-security-policy';

export default defineConfig({
  main: {},
  renderer: {
    plugins: [react(), contentSecurityPolicy()],
  },
});
