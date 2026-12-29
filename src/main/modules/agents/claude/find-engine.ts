import { createRequire } from 'node:module';
import { join } from 'node:path';

const ENGINE = `claude-agent-sdk-${process.platform}-${process.arch}`;
const PROGRAM = process.platform === 'win32' ? 'claude.exe' : 'claude';

interface Installation {
  isPackaged: boolean;
  resourcesPath: string;
}

/**
 * In the installed app, Claude Code is next to the app's archive, because Windows cannot start
 * a program from inside it. See `asarUnpack` in electron-builder.yml.
 */
export function findEngine({ isPackaged, resourcesPath }: Installation): string | undefined {
  if (!isPackaged) return undefined;
  return join(resourcesPath, 'app.asar.unpacked/node_modules/@anthropic-ai', ENGINE, PROGRAM);
}

/** During development, the Agent SDK brings Claude Code as a package. */
export const findPackage = (): string =>
  createRequire(import.meta.url).resolve(`@anthropic-ai/${ENGINE}/${PROGRAM}`);
