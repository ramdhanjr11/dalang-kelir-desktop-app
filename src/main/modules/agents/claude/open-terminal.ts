import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { createAgentEnvironment } from '../../../platform/agent-environment';
import { endTree } from '../../../platform/follow-process';
import { Refusal } from '../../../refusal';
import type { AgentTerminal, TerminalOptions } from '../agent-provider';
import { patience } from './app-server';
import { findPackage } from './find-engine';
import { openTerminalDoor } from './terminal-door';
import { KEY_VARIABLE, listArguments, writeTerminalFiles } from './terminal-files';

function findProgram(engine: string | undefined): string {
  try {
    const program = engine ?? findPackage();
    if (existsSync(program)) return program;
  } catch {
    // The package is not there either.
  }
  throw new Refusal('no_claude');
}

/** Names of models and sessions end up on a command line, so nothing else may be in them. */
function quote(argument: string): string {
  if (!/^[\w.,:/\\%[\]-]*$/.test(argument)) throw new Error('This cannot be on a command line.');
  return `"${argument}"`;
}

interface Window {
  program: string;
  folder: string;
  /** Where the files are that the arguments name with `PLACE`. */
  files: string;
  list: string[];
  environment: Record<string, string>;
}

const PLACE = '%DALANG_FILES%';

function startWindow({ program, folder, files, list, environment }: Window): ChildProcess {
  // Paths come from variables, so a name with special characters cannot become a command.
  const command = `start "Dalang Kelir" /wait "%DALANG_PROGRAM%" ${list.map(quote).join(' ')}`;
  return spawn('cmd.exe', ['/d', '/v:off', '/c', command], {
    cwd: folder,
    env: {
      ...createAgentEnvironment(process.env),
      ...patience,
      ...environment,
      DALANG_PROGRAM: program,
      DALANG_FILES: files,
    },
    stdio: 'ignore',
    windowsHide: true,
    windowsVerbatimArguments: true,
  });
}

/** Opens Claude Code in a window of its own. The user talks to it there. */
export async function openTerminal(
  options: TerminalOptions,
  engine: string | undefined,
  environment: Record<string, string> = {},
): Promise<AgentTerminal> {
  if (process.platform !== 'win32') throw new Refusal('no_terminal');
  const program = findProgram(engine);
  const door = await openTerminalDoor(options);
  const files = await writeTerminalFiles(options.instructions, door.url);
  const child = startWindow({
    program,
    folder: options.folder,
    files: files.folder,
    list: listArguments(options, PLACE),
    environment: { ...environment, [KEY_VARIABLE]: door.key },
  });
  const cleanUp = async () => {
    door.close();
    await files.remove().catch(() => undefined);
  };
  const closed = once(child, 'exit').then(cleanUp, cleanUp);
  await once(child, 'spawn').catch(() => {
    throw new Refusal('no_terminal');
  });
  return {
    closed,
    close: () => {
      endTree(child);
    },
  };
}
