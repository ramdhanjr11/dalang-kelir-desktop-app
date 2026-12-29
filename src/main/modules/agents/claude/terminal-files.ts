import { rmSync } from 'node:fs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TerminalOptions } from '../agent-provider';
import { hookNames } from './answer-hook';
import { APP_SERVER } from './app-tool-names';
import { hiddenFiles } from './hidden-files';
import { HOOKS_PATH, TOOLS_PATH } from './terminal-door';

/** Claude Code reads the key from here. The files only name the variable. */
export const KEY_VARIABLE = 'DALANG_TERMINAL_KEY';
const headers = { Authorization: `Bearer \${${KEY_VARIABLE}}` };

const files = { instructions: 'instructions.md', tools: 'tools.json', settings: 'settings.json' };

function createSettings(url: string): object {
  const hook = {
    type: 'http',
    url: `${url}${HOOKS_PATH}`,
    headers,
    allowedEnvVars: [KEY_VARIABLE],
    // Without an answer of the app nothing is allowed.
    onFailure: 'block',
  };
  return {
    permissions: { deny: hiddenFiles },
    // Uses the colours that the page gives its terminal, so it looks like the rest of the app.
    theme: 'dark-ansi',
    hooks: Object.fromEntries(hookNames.map((name) => [name, [{ hooks: [hook] }]])),
  };
}

/** Everything that is too long for a command line. None of it is secret. */
export async function writeTerminalFiles(instructions: string, url: string) {
  const folder = await mkdtemp(join(tmpdir(), 'dalang-kelir-terminal-'));
  const server = { type: 'http', url: `${url}${TOOLS_PATH}`, headers };
  await Promise.all([
    writeFile(join(folder, files.instructions), instructions),
    writeFile(join(folder, files.tools), JSON.stringify({ mcpServers: { [APP_SERVER]: server } })),
    writeFile(join(folder, files.settings), JSON.stringify(createSettings(url))),
  ]);
  return {
    folder,
    /** At once, because the app may be closing. Claude Code has read them when it started. */
    remove: () => {
      try {
        rmSync(folder, { recursive: true, force: true });
      } catch {
        // Windows clears its folder for temporary files.
      }
    },
  };
}

/** `folder` is where the files are. */
export function listArguments(options: TerminalOptions, folder: string): string[] {
  const { model, resume, builtInTools } = options;
  return [
    ...(resume ? ['--resume', resume] : []),
    ...['--model', model],
    ...['--append-system-prompt-file', join(folder, files.instructions)],
    ...['--mcp-config', join(folder, files.tools), '--strict-mcp-config'],
    // Settings of the computer or the project could allow actions behind the app's back.
    ...['--settings', join(folder, files.settings), '--setting-sources', ''],
    ...['--tools', builtInTools.join(',')],
    ...['--allowedTools', `mcp__${APP_SERVER}`],
    ...['--permission-mode', 'default'],
  ];
}
