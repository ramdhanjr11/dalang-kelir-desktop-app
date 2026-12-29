import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { basename, dirname } from 'node:path';
import { createAgentEnvironment } from '../../../platform/agent-environment';
import { Refusal } from '../../../refusal';
import { findPackage } from './find-engine';

/**
 * Opens the sign-in of Claude Code in a window of its own and waits until that is closed. It
 * belongs to Claude Code: the app does not read what happens there.
 */
export async function openSignIn(
  engine: string | undefined,
  environment: Record<string, string> = {},
): Promise<void> {
  if (process.platform !== 'win32') throw new Refusal('no_terminal');
  const program = engine ?? findPackage();
  // `start` opens the window. The folder is not part of the command line, so its name is safe.
  const command = `start "Claude Code" /wait .\\${basename(program)} auth login --claudeai`;
  const child = spawn('cmd.exe', ['/d', '/c', command], {
    cwd: dirname(program),
    env: { ...createAgentEnvironment(process.env), ...environment },
    stdio: 'ignore',
    windowsHide: true,
    windowsVerbatimArguments: true,
  });
  await once(child, 'exit').catch(() => {
    throw new Refusal('no_terminal');
  });
}
