import { join } from 'node:path';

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
  const engine = `claude-agent-sdk-${process.platform}-${process.arch}`;
  const program = process.platform === 'win32' ? 'claude.exe' : 'claude';
  return join(resourcesPath, 'app.asar.unpacked/node_modules/@anthropic-ai', engine, program);
}
