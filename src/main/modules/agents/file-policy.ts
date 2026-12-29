import { existsSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { isSecretName } from '../../../shared/secret-files';
import type { ToolAnswer, ToolRequest } from './agent-provider';

/** The tools an agent works with. Commands and everything online need a permission. */
export const fileTools = ['Read', 'Glob', 'Grep', 'Edit', 'Write'] as const;

const pathFields = { Read: 'file_path', Edit: 'file_path', Write: 'file_path' } as const;
const searchFields = { Glob: 'path', Grep: 'path' } as const;
const fields: Record<string, string | undefined> = { ...pathFields, ...searchFields };

/** Follows links in the part of the path that exists, so a link cannot lead outside. */
function findRealPath(path: string): string {
  if (existsSync(path)) return realpathSync.native(path);
  const parent = dirname(path);
  return parent === path ? path : join(findRealPath(parent), path.slice(parent.length));
}

export function isAllowedPath(folder: string, path: string): boolean {
  // Claude Code reads a tilde as the home folder.
  if (path.trim().startsWith('~')) return false;
  const inside = relative(findRealPath(folder), findRealPath(resolve(folder, path)));
  const names = inside.split(sep);
  if (isAbsolute(inside) || names[0] === '..') return false;
  return !names.some(isSecretName);
}

/** A pattern can name a place by itself, so its fixed start must be inside as well. */
function isAllowedPattern(folder: string, pattern: unknown): boolean {
  if (pattern === undefined) return true;
  if (typeof pattern !== 'string') return false;
  const start = /^[^*?[{]*/.exec(pattern)?.[0] ?? '';
  const rest = pattern.slice(start.length);
  if (/(^|[\\/{},])\.\.($|[\\/{},])/.test(pattern) || /[a-z]:|~/i.test(rest)) return false;
  return isAllowedPath(folder, start || '.');
}

/** Lets an agent read and change files of its own task only, and no secret files. */
export function checkFileTool(folder: string, { tool, input }: ToolRequest): ToolAnswer {
  const field = fields[tool];
  if (!field) return { allowed: false, message: `${tool} is not allowed. Use the dalang tools.` };
  const path = input[field] ?? (tool in searchFields ? '.' : undefined);
  const pattern = tool === 'Glob' ? input['pattern'] : input['glob'];
  const isAllowed =
    typeof path === 'string' && isAllowedPath(folder, path) && isAllowedPattern(folder, pattern);
  if (isAllowed) return { allowed: true };
  return {
    allowed: false,
    message: 'This path is outside the folder of your task or holds secrets. Do not try again.',
  };
}
