import { existsSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import type { ToolAnswer, ToolRequest } from './agent-provider';

/** The tools an agent works with. Commands and everything online need a permission. */
export const fileTools = ['Read', 'Glob', 'Grep', 'Edit', 'Write'] as const;

const pathFields = { Read: 'file_path', Edit: 'file_path', Write: 'file_path' } as const;
const searchFields = { Glob: 'path', Grep: 'path' } as const;
const fields: Record<string, string | undefined> = { ...pathFields, ...searchFields };

const secretNames = /^(\.git|\.ssh|\.env(\..*)?|\.npmrc|\.netrc|id_(rsa|ed25519|ecdsa)|.*\.pem)$/;

/** Follows links in the part of the path that exists, so a link cannot lead outside. */
function findRealPath(path: string): string {
  if (existsSync(path)) return realpathSync.native(path);
  const parent = dirname(path);
  return parent === path ? path : join(findRealPath(parent), path.slice(parent.length));
}

/** Windows ignores case, trailing dots and spaces, and reads "name:stream" as "name". */
const normalizeName = (name: string) =>
  name
    .toLowerCase()
    .replace(/:.*$/, '')
    .replace(/[. ]+$/, '');

export function isAllowedPath(folder: string, path: string): boolean {
  const inside = relative(findRealPath(folder), findRealPath(resolve(folder, path)));
  const names = inside.split(sep);
  if (isAbsolute(inside) || names[0] === '..') return false;
  return !names.some((name) => secretNames.test(normalizeName(name)));
}

/** Lets an agent read and change files of its own task only, and no secret files. */
export function checkFileTool(folder: string, { tool, input }: ToolRequest): ToolAnswer {
  const field = fields[tool];
  if (!field) return { allowed: false, message: `${tool} is not allowed. Use the dalang tools.` };
  const path = input[field] ?? (tool in searchFields ? '.' : undefined);
  if (typeof path === 'string' && isAllowedPath(folder, path)) return { allowed: true };
  return {
    allowed: false,
    message: 'This path is outside the folder of your task or holds secrets. Do not try again.',
  };
}
