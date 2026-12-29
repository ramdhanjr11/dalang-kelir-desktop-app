import { existsSync } from 'node:fs';
import type { IPty } from 'node-pty';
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

interface Start {
  program: string;
  list: string[];
  folder: string;
  environment: Record<string, string>;
}

async function start({ program, list, folder, environment }: Start) {
  // Only loaded here, because it has no program for other systems.
  const { spawn } = await import('node-pty');
  return spawn(program, list, {
    cwd: folder,
    env: { ...createAgentEnvironment(process.env), ...patience, ...environment },
    // The console of Windows itself stays behind after the program has ended.
    useConptyDll: true,
  });
}

const WHO_ARE_YOU = '\x1b[c';
const A_SIMPLE_TERMINAL = '\x1b[?1;2c';

/** Connects the program with the app. */
function follow(
  program: IPty,
  onOutput: (text: string) => void,
  cleanUp: () => void,
): AgentTerminal {
  const { promise: closed, resolve } = Promise.withResolvers<undefined>();
  let hasEnded = false;
  let isKnown = false;
  program.onExit(() => {
    hasEnded = true;
    cleanUp();
    resolve(undefined);
  });
  program.onData((text) => {
    // The console waits for this answer before it shows anything, maybe before a page is there.
    const asks = !isKnown && text.includes(WHO_ARE_YOU);
    if (asks) program.write(A_SIMPLE_TERMINAL);
    isKnown ||= asks;
    onOutput(asks ? text.replace(WHO_ARE_YOU, '') : text);
  });
  return {
    closed,
    write: (text) => {
      if (!hasEnded) program.write(text);
    },
    resize: ({ columns, rows }) => {
      if (!hasEnded) program.resize(columns, rows);
    },
    close: () => {
      if (hasEnded) return;
      cleanUp();
      endTree(program);
    },
  };
}

/** Starts Claude Code for a terminal in the window of the app. The user talks to it there. */
export async function openTerminal(
  options: TerminalOptions,
  engine: string | undefined,
  environment: Record<string, string> = {},
): Promise<AgentTerminal> {
  if (process.platform !== 'win32') throw new Refusal('no_terminal');
  const program = findProgram(engine);
  const door = await openTerminalDoor(options);
  const files = await writeTerminalFiles(options.instructions, door.url);
  const cleanUp = () => {
    door.close();
    files.remove();
  };
  try {
    const running = await start({
      program,
      folder: options.folder,
      list: listArguments(options, files.folder),
      environment: { ...environment, [KEY_VARIABLE]: door.key },
    });
    return follow(running, options.onOutput, cleanUp);
  } catch {
    cleanUp();
    throw new Refusal('no_terminal');
  }
}
