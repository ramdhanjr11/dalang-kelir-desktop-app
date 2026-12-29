import { createReadStream } from 'node:fs';
import { lstat, open } from 'node:fs/promises';
import { join } from 'node:path';
import type { ChangedFile, FileChange } from '../../../../shared/work';
import { readGitStart, runGit } from '../../../platform/git';
import { Refusal } from '../../../refusal';
import { hasCopy } from './make-copy';
import { parseDiff } from './parse-diff';
import { branchOf } from './workspaces.adapter';

const SHOWN_LINES = 5_000;
const LONGEST_LINE = 2_000;
/** Enough for every line that is shown, unless the lines are very long. */
const MOST_SHOWN = 5_000_000;

export interface Changes {
  /** Every file that differs from where the task started, saved or not. */
  list: (projectFolder: string, taskId: string) => Promise<ChangedFile[]>;
  read: (projectFolder: string, taskId: string, path: string) => Promise<FileChange>;
}

const split = (output: string): string[] => output.split('\0').filter(Boolean);

/** Reads only. It never waits for or takes the lock of the agent's own Git. */
const readOnly = ['--no-optional-locks', '--literal-pathspecs'];
const readGit = (folder: string, ...command: string[]) => runGit(folder, ...readOnly, ...command);

async function readStart(path: string, size: number): Promise<string> {
  const file = await open(path);
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(size), 0, size, 0);
    return buffer.toString('utf8', 0, bytesRead);
  } finally {
    await file.close();
  }
}

interface FileStart {
  lines: string[];
  isCut: boolean;
}

/** The lines of a file Git does not know yet. A link or a binary file has none. */
async function readNewFile(path: string): Promise<FileStart> {
  const info = await lstat(path);
  const isCut = info.size > MOST_SHOWN;
  const text = info.isFile() ? await readStart(path, Math.min(info.size, MOST_SHOWN)) : '';
  if (!text || text.includes('\0')) return { lines: [], isCut: false };
  return { lines: text.replace(/\r?\n$/, '').split(/\r?\n/), isCut };
}

async function countLines(path: string): Promise<number> {
  const { lines, isCut } = await readNewFile(path);
  if (!isCut) return lines.length;
  let count = 0;
  for await (const chunk of createReadStream(path) as AsyncIterable<Buffer>) {
    for (let at = chunk.indexOf(10); at !== -1; at = chunk.indexOf(10, at + 1)) count += 1;
  }
  return count;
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
    newFiles.map(async (path) => ({
      path,
      added: await countLines(join(folder, path)),
      removed: 0,
    })),
  );
  return [...known, ...unknown].sort((one, two) => one.path.localeCompare(two.path));
}

async function readLines(folder: string, base: string, path: string): Promise<FileChange> {
  if ((await listNewFiles(folder)).includes(path)) {
    const { lines, isCut } = await readNewFile(join(folder, path));
    return {
      lines: lines.map((text, index) => ({ kind: 'added', number: index + 1, text })),
      isCut,
    };
  }
  const command = [...readOnly, 'diff', ...diffOptions, base, '--', path];
  const { text, isCut } = await readGitStart(folder, MOST_SHOWN, ...command);
  return { lines: parseDiff(text), isCut };
}

async function readOne(folder: string, base: string, path: string): Promise<FileChange> {
  const { lines, isCut } = await readLines(folder, base, path);
  const shown = lines.slice(0, SHOWN_LINES);
  return {
    lines: shown.map((line) => ({ ...line, text: line.text.slice(0, LONGEST_LINE) })),
    isCut: isCut || lines.length > SHOWN_LINES,
  };
}

export function createChanges(root: string): Changes {
  /** Undefined while the task has no folder yet. */
  const findWork = async (projectFolder: string, taskId: string) => {
    const folder = join(root, taskId);
    if (!hasCopy(folder)) return undefined;
    const base = await readGit(projectFolder, 'merge-base', 'HEAD', branchOf(taskId));
    return { folder, base };
  };
  return {
    list: async (projectFolder, taskId) => {
      const work = await findWork(projectFolder, taskId);
      return work ? listAll(work.folder, work.base) : [];
    },
    read: async (projectFolder, taskId, path) => {
      const work = await findWork(projectFolder, taskId);
      if (!work) throw new Refusal('not_found');
      return readOne(work.folder, work.base, path);
    },
  };
}
