import type { Plugin } from 'vite';

const released = {
  'default-src': "'none'",
  'script-src': "'self'",
  'style-src': "'self'",
  'img-src': "'self' data:",
  'font-src': "'self'",
  'base-uri': "'none'",
  'form-action': "'none'",
};

// Vite's live reload needs inline code and a local connection. Released builds never get these.
const development = {
  ...released,
  'script-src': "'self' 'unsafe-inline'",
  'style-src': "'self' 'unsafe-inline'",
  'connect-src': "'self' ws://localhost:*",
};

export function buildPolicy(isDevelopment: boolean): string {
  return Object.entries(isDevelopment ? development : released)
    .map(([directive, sources]) => `${directive} ${sources}`)
    .join('; ');
}

export function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    transformIndexHtml: (_html, { server }) => [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: buildPolicy(server !== undefined),
        },
        injectTo: 'head-prepend',
      },
    ],
  };
}
