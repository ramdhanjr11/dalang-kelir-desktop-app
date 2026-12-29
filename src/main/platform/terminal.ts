import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { Refusal } from '../refusal';
import { createAgentEnvironment } from './agent-environment';

/**
 * Opens a window with PowerShell in a folder. It belongs to the user: it gets no keys from the
 * environment of the app, and it stays open when the app closes.
 */
export async function openTerminal(folder: string): Promise<void> {
  if (process.platform !== 'win32') throw new Refusal('no_terminal');
  const environment = createAgentEnvironment(process.env);
  // A Claude Code that the user starts there is not part of this app.
  delete environment['CLAUDE_AGENT_SDK_CLIENT_APP'];
  // `start` opens the window. The folder is not part of the command line, so its name is safe.
  const child = spawn('cmd.exe', ['/d', '/c', 'start "" powershell.exe -NoLogo'], {
    cwd: folder,
    env: environment,
    stdio: 'ignore',
    windowsHide: true,
    windowsVerbatimArguments: true,
  });
  const exitCode = await once(child, 'exit').then(
    ([code]) => code as unknown,
    () => undefined,
  );
  if (exitCode !== 0) throw new Refusal('no_terminal');
}
