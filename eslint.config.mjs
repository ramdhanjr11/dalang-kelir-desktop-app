import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const countCodeOnly = { skipBlankLines: true, skipComments: true };

// The numbers come from .claude/rules/code.md. Change them there first.
const sizeLimits = {
  'max-lines': ['error', { max: 200, ...countCodeOnly }],
  'max-lines-per-function': ['error', { max: 40, ...countCodeOnly }],
  'max-params': ['error', 3],
  'max-depth': ['error', 3],
};

export default defineConfig(
  globalIgnores(['out/', 'dist/', 'coverage/', 'design/', 'test-results/', 'playwright-report/']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,mts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.web.json', './tsconfig.e2e.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: sizeLimits,
  },
  {
    files: ['**/*.tsx'],
    extends: [reactHooks.configs.flat.recommended],
    rules: { 'max-lines-per-function': ['error', { max: 100, ...countCodeOnly }] },
  },
  {
    // A describe block wraps many tests, so its length says nothing about complexity.
    files: ['**/*.test.{ts,tsx}', 'tests/**/*.ts'],
    rules: { 'max-lines-per-function': 'off' },
  },
  {
    files: ['src/renderer/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(electron|node:.*)$|/main/',
              message: 'The renderer reaches the main process only through typed IPC.',
            },
          ],
        },
      ],
    },
  },
);
