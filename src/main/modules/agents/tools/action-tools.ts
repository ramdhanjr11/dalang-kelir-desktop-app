import { z } from 'zod';
import { createServerTools } from './server-tools';
import { createServiceTools } from './service-tools';
import type { ServiceOptions } from './prepare-service';
import type { PreparedAction } from '../../vault';
import type { AppTool } from '../agent-provider';
import { prepareCommand, prepareDelete, preparePush } from './prepare-actions';
import { defineAppTool, reason } from './task-tools';

interface ActionToolOptions extends ServiceOptions {
  folder: string;
  /** Commits what is there, so a push has everything. */
  save: () => Promise<void>;
  request: (action: PreparedAction) => Promise<string>;
}

/** What an agent may ask for. Each call waits until it was allowed, run or refused. */
export function createActionTools(options: ActionToolOptions): AppTool[] {
  const { folder, branch, save, request } = options;
  return [
    defineAppTool({
      name: 'run_command',
      description:
        'Run one command line in your folder, such as the tests. The user may have to approve it.',
      input: { command: z.string().trim().min(1).max(2_000), reason },
      run: async (input) => request(prepareCommand(folder, input.command, input.reason)),
    }),
    defineAppTool({
      name: 'delete_file',
      description: 'Delete one file in your folder. The user may have to approve it.',
      input: { path: z.string().trim().min(1).max(1_000), reason },
      run: async (input) => request(await prepareDelete(folder, input.path, input.reason)),
    }),
    defineAppTool({
      name: 'push_work',
      description:
        'Commit your work and push it to the branch of your task. Only when the task asks for it.',
      input: { reason },
      run: async (input) => {
        await save();
        return request(await preparePush(folder, branch, input.reason));
      },
    }),
    ...createServiceTools(options),
    ...createServerTools(options),
  ];
}
