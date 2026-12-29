import { existsSync } from 'node:fs';
import { lstat, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ChangedFile, ChangedLine, FileChange } from '../../../../shared/work';
import { runGit } from '../../../platform/git';
import { Refusal } from '../../../refusal';
import { parseDiff } from './parse-diff';
import { branchOf } from './workspaces.adapter';

const SHOWN_LINES = 5_000;
const LONGEST_LINE = 2_000;
const LARGEST_FILE = 5_000_000;

export interface Changes {
  /** Every file that differs from where the task started, saved or not. */
  list: (projectFolder: string, taskId: string) => Promise<ChangedFile[]>;
  read: (projectFolder: string, taskId: string, path: string) => Promise<FileChange>;
}

const split = (output: string): string[] => output.split('\0').filter(Boolean);

/** Reads only. It never waits for or takes the lock of the agent's own Git. */
const readGit = (folder: string, ...command: string[]) =>
  runGit(folder, '--no-optional-locks', '--literal-pathspecs', ...command);

/** The lines of a file Git does not know yet. A link or a binary file has none. */
async function readNewFile(path: string): Promise<string[]> {
  const info = await lstat(path);
  if (!info.isFile() || info.size > LARGEST_FILE) return [];
  const text = await readFile(path, 'utf8');
  if (!text || text.includes('\0')) return [];
  return text.replace(/\r?\n$/, '').split(/\r?\n/);
}

const listNewFiles = async (folder: string) =>
  split(await readGit(folder, 'ls-files', '--others', '--exclude-standard', '-z'));

const diffOptions = ['--no-renames', '--no-ext-diff', '--no-textconv', '--no-color'];

/** Compares with where the task started, so later work in the project does not count. */
async function listAll(folder: string, base: string): Promise<ChangedFile[]> {
  const [counts, newFiles] = await Promise.all([
    readGit(folder, 'diff', ...diffOptions, '--numstat', '-z', base),
    listNewFiles(folder),
  ]);
  const known = split(counts).map((line) => {
    const [added, removed, ...path] = line.split('\t');
    // Git prints a dash for binary files.
    return { path: path.join('\t'), added: Number(added) || 0, removed: Number(removed) || 0 };
  });
  const unknown = await Promise.all(
    newFiles.map(async (path) => {
      const lines = await readNewFile(join(folder, path));
      return { path, added: lines.length, removed: 0 };
    }),
  );
  return [...known, ...unknown].sort((one, two) => one.path.localeCompare(two.path));
}

async function readOne(folder: string, base: string, path: string): Promise<FileChange> {
  const isNew = (await listNewFiles(folder)).includes(path);
  const lines: ChangedLine[] = isNew
    ? (await readNewFile(join(folder, path))).map((text, index) => ({
        kind: 'added',
        number: index + 1,
        text,
      }))
    : parseDiff(await readGit(folder, 'diff', ...diffOptions, base, '--', path));
  const shown = lines.slice(0, SHOWN_LINES);
  return {
    lines: shown.map((line) => ({ ...line, text: line.text.slice(0, LONGEST_LINE) })),
    isCut: lines.length > SHOWN_LINES,
  };
}

export function createChanges(root: string): Changes {
  /** Undefined while the task has no folder yet. */
  const open = async (projectFolder: string, taskId: string) => {
    const folder = join(root, taskId);
    if (!existsSync(folder)) return undefined;
    const base = await readGit(projectFolder, 'merge-base', 'HEAD', branchOf(taskId));
    return { folder, base };
  };
  return {
    list: async (projectFolder, taskId) => {
      const work = await open(projectFolder, taskId);
      return work ? listAll(work.folder, work.base) : [];
    },
    read: async (projectFolder, taskId, path) => {
      const work = await open(projectFolder, taskId);
      if (!work) throw new Refusal('not_found');
      return readOne(work.folder, work.base, path);
    },
  };
}
