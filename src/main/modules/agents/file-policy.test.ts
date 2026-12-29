import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { checkFileTool } from './file-policy';

const folder = join(tmpdir(), 'dalang-kelir-policy', 'project');
const isAllowed = (tool: string, input: Record<string, unknown>) =>
  checkFileTool(folder, { tool, input }).allowed;

it.each(['**/*.ts', 'src/{a,b}/*.ts', join(folder, 'src/**'), 'a..b/*'])(
  'lets a search stay inside with %s',
  (pattern) => {
    expect(isAllowed('Glob', { pattern })).toBe(true);
    expect(isAllowed('Grep', { pattern: '../any text', glob: pattern })).toBe(true);
  },
);

it.each([join(folder, '../other/**'), '../*', 'src/../../*', '{..,src}/*', '{C:/x,y}/*', '~/*'])(
  'refuses a search outside with %s',
  (pattern) => {
    expect(isAllowed('Glob', { pattern })).toBe(false);
    expect(isAllowed('Grep', { pattern: 'text', glob: pattern })).toBe(false);
  },
);

it.each(['.env', '.ENV.local', 'server.key', 'a/.aws/config', 'id_rsa', 'x.pem.', '~/notes.txt'])(
  'refuses to read %s',
  (file_path) => {
    expect(isAllowed('Read', { file_path })).toBe(false);
  },
);

it.each(['src/env.ts', 'keyboard.ts', '.env-readme', 'src/key/index.ts'])(
  'reads the normal file %s',
  (file_path) => {
    expect(isAllowed('Read', { file_path })).toBe(true);
  },
);
