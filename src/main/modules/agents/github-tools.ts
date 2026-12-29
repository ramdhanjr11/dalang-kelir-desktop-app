import { z } from 'zod';
import type { PreparedAction } from '../vault';
import type { AppTool } from './agent-provider';
import {
  prepareChangeIssue,
  prepareCreateIssue,
  prepareOpenPullRequest,
  prepareReadIssues,
  type GitHubOptions,
} from './prepare-github';
import { defineAppTool, reason } from './task-tools';

interface GitHubToolOptions extends GitHubOptions {
  request: (action: PreparedAction) => Promise<string>;
}

const account = z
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

function createPullRequestTool({ request, ...options }: GitHubToolOptions): AppTool {
  return defineAppTool({
    name: 'open_pull_request',
    description:
      'Open a pull request on GitHub for the branch of your task. Call push_work first. Only when the task asks for it.',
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

/** What an agent may ask for on GitHub. It never gets the key. */
export function createGitHubTools({ request, ...options }: GitHubToolOptions): AppTool[] {
  return [
    defineAppTool({
      name: 'read_issues',
      description:
        'List the open issues of this project on GitHub, or read one of them by its number.',
      input: { number: z.int().positive().optional(), account, reason },
      run: async (input) => request(prepareReadIssues(options, input)),
    }),
    defineAppTool({
      name: 'create_issue',
      description:
        'Create an issue on GitHub. Only when the task asks for it. For the Board, use report_problem.',
      input: { ...text, account, reason },
      run: async (input) => request(prepareCreateIssue(options, input)),
    }),
    defineAppTool({
      name: 'change_issue',
      description:
        'Comment on an issue on GitHub, and close it if you want. Only when the task asks for it.',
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
  ];
}
