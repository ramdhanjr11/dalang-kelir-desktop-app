import { z } from 'zod';
import type { PreparedAction } from '../../vault';
import type { AppTool } from '../agent-provider';
import {
  prepareChangeIssue,
  prepareCreateIssue,
  prepareOpenPullRequest,
  prepareReadIssues,
} from './prepare-host';
import { prepareServiceCall, type ServiceOptions } from './prepare-service';
import { defineAppTool, reason } from './task-tools';

export interface ServiceToolOptions extends ServiceOptions {
  request: (action: PreparedAction) => Promise<string>;
}

export const account = z
  .string()
  .trim()
  .max(60)
  .optional()
  .describe('The name of the account. Only needed when the project has several.');
const text = {
  title: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .regex(/^[^\r\n]*$/),
  // One kind of line break, so the user sees exactly what is sent.
  body: z
    .string()
    .trim()
    .max(20_000)
    .transform((body) => body.replaceAll('\r\n', '\n')),
};

function createPullRequestTool({ request, ...options }: ServiceToolOptions): AppTool {
  return defineAppTool({
    name: 'open_pull_request',
    description:
      'Open a pull request on GitHub, or a merge request on GitLab, for the branch of your task. Call push_work first. Only when the task asks for it.',
    input: {
      ...text,
      base: z
        .string()
        .regex(/^[\w./-]{1,200}$/)
        .describe('The branch that the work should go into, such as main.'),
      account,
      reason,
    },
    run: async (input) => request(prepareOpenPullRequest(options, input)),
  });
}

function createCallTool({ request, ...options }: ServiceToolOptions): AppTool {
  return defineAppTool({
    name: 'call_service',
    description:
      'Send one request to another connected service, such as Unity. The key is added for you. Only when the task asks for it.',
    input: {
      method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
      path: z.string().trim().min(1).max(1_000).describe('Inside the service, such as /builds.'),
      body: z.string().max(20_000).optional().describe('As JSON.'),
      account,
      reason,
    },
    run: async (input) => request(prepareServiceCall(options, input)),
  });
}

/** What an agent may ask for at the services of the accounts. It never gets the key. */
export function createServiceTools({ request, ...options }: ServiceToolOptions): AppTool[] {
  return [
    defineAppTool({
      name: 'read_issues',
      description:
        'List the open issues of this project on GitHub or GitLab, or read one of them by its number.',
      input: { number: z.int().positive().optional(), account, reason },
      run: async (input) => request(prepareReadIssues(options, input)),
    }),
    defineAppTool({
      name: 'create_issue',
      description:
        'Create an issue on GitHub or GitLab. Only when the task asks for it. For the Board, use report_problem.',
      input: { ...text, account, reason },
      run: async (input) => request(prepareCreateIssue(options, input)),
    }),
    defineAppTool({
      name: 'change_issue',
      description:
        'Comment on an issue on GitHub or GitLab, and close it if you want. Only when the task asks for it.',
      input: {
        number: z.int().positive(),
        comment: text.body.pipe(z.string().min(1)),
        close: z.boolean().default(false),
        account,
        reason,
      },
      run: async (input) => request(prepareChangeIssue(options, input)),
    }),
    createPullRequestTool({ request, ...options }),
    createCallTool({ request, ...options }),
  ];
}
