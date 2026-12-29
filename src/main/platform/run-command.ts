import { spawn } from 'node:child_process';
import { createAgentEnvironment } from './agent-environment';
import { followOptions, followProcess, type CommandResult } from './follow-process';

/** Runs one command line in a folder, without the keys of this computer's environment. */
export function runCommand(
  command: string,
  folder: string,
  signal: AbortSignal,
): Promise<CommandResult> {
  const env = createAgentEnvironment(process.env);
  return followProcess(spawn(command, { ...followOptions, cwd: folder, shell: true, env }), signal);
}
