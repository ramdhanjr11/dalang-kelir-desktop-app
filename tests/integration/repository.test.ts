import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { runGit } from '../../src/main/platform/git';
import { checkRepository, repositories } from '../../src/main/platform/repository';

let root: string;
let folder: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'dalang-kelir-git-'));
  folder = join(root, 'project');
  mkdirSync(join(folder, 'sub', '.aws'), { recursive: true });
  mkdirSync(join(folder, 'node_modules', 'big'), { recursive: true });
  const files = ['a.txt', '.env', 'sub/b.txt', 'sub/.ENV', 'sub/.aws/config', 'sub/x.pem'];
  for (const name of [...files, 'node_modules/big/index.js'])
    writeFileSync(join(folder, name), 'x');
  vi.stubEnv('GIT_CEILING_DIRECTORIES', root);
  vi.stubEnv('GIT_CONFIG_NOSYSTEM', '1');
  vi.stubEnv('GIT_CONFIG_GLOBAL', join(root, 'settings'));
  writeFileSync(join(root, 'settings'), '[user]\n\tname = Test\n\temail = test@example.com\n');
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

it('makes a repository without secret files and packages', { timeout: 20_000 }, async () => {
  expect(await repositories.exists(folder)).toBe(false);
  await repositories.create(folder);
  expect(await repositories.exists(folder)).toBe(true);
  const files = await runGit(folder, 'ls-tree', '-r', '--name-only', 'HEAD');
  expect(files.split('\n')).toEqual(['a.txt', 'sub/b.txt']);
  await expect(checkRepository(folder)).resolves.toBeUndefined();
});

it('says when Git has no name, before anything is made', { timeout: 20_000 }, async () => {
  writeFileSync(join(root, 'settings'), '[user]\n\tuseConfigOnly = true\n');
  await expect(repositories.create(folder)).rejects.toThrow('no_git_name');
  expect(await repositories.exists(folder)).toBe(false);
});

it('tells a missing Git and a missing folder apart from a missing repository', async () => {
  await expect(checkRepository(folder)).rejects.toThrow('no_repository');
  await expect(checkRepository(join(root, 'gone'))).rejects.toThrow('folder_missing');
  vi.stubEnv('PATH', '');
  vi.stubEnv('Path', '');
  await expect(checkRepository(folder)).rejects.toThrow('no_git');
});
