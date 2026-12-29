import { z } from 'zod';
import type { AppTool } from '../agent-provider';
import { prepareReadServer, prepareRunOnServer } from './prepare-server';
import { account, type ServiceToolOptions } from './service-tools';
import { defineAppTool, reason } from './task-tools';

/** What an agent may ask for on a server. It never gets the key or a connection of its own. */
export function createServerTools({ request, ...options }: ServiceToolOptions): AppTool[] {
  return [
    defineAppTool({
      name: 'read_server',
      description:
        'Read a file or list a folder on the server of this project. Only inside the folder that the user allowed.',
      input: { path: z.string().trim().min(1).max(1_000).default('.'), account, reason },
      run: async (input) => request(prepareReadServer(options, input)),
    }),
    defineAppTool({
      name: 'run_on_server',
      description:
        'Run one command line on the server of this project, starting in its folder. The user always has to approve it. Only when the task asks for it.',
      input: { command: z.string().trim().min(1).max(2_000), account, reason },
      run: async (input) => request(prepareRunOnServer(options, input)),
    }),
  ];
}
