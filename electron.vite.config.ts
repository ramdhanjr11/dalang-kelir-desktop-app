import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';
import { contentSecurityPolicy } from './tools/content-security-policy';

/** The app with a pretend agent. Only `--mode e2e` builds it, so it never ships. */
const testEntry = { 'pretend-agent-app': 'tests/e2e/pretend-agent-app.ts' };

export default defineConfig(({ mode }) => ({
  main: {
    build: {
      rolldownOptions: {
        input: { index: 'src/main/index.ts', ...(mode === 'e2e' && testEntry) },
        // Code finds the page and the preload script from the folder it is in.
        output: { chunkFileNames: '[name]-[hash].js' },
      },
    },
  },
  preload: {},
  renderer: {
    // Inlined files would need a looser Content Security Policy.
    build: { assetsInlineLimit: 0 },
    plugins: [react(), contentSecurityPolicy()],
  },
}));
