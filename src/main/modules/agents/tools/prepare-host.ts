import { removeSecrets } from '../../../platform/remove-secrets';
import type { PreparedAction } from '../../vault';
import { DATA, prepareHost, type Input, type ServiceOptions } from './prepare-service';

export function prepareReadIssues(
  options: ServiceOptions,
  { number, ...input }: Input & { number?: number | undefined },
): PreparedAction {
  return prepareHost(options, {
    ...input,
    kind: 'read_issues',
    shown: number ? `Issue ${String(number)}` : 'Open issues',
    run: async (access, host) => {
      if (number) {
        const { title, body } = await host.readIssue(access, number);
        return {
          result: `Read issue ${String(number)}`,
          text: `${DATA}\n\n${title}\n\n${removeSecrets(body)}`,
        };
      }
      const issues = await host.listIssues(access);
      const lines = issues.map((issue) => `${String(issue.number)}. ${issue.title}`);
      const count = `Read ${String(issues.length)} issues`;
      return { result: count, text: [DATA, '', ...lines].join('\n') };
    },
  });
}

export function prepareCreateIssue(
  options: ServiceOptions,
  { title, body, ...input }: Input & { title: string; body: string },
): PreparedAction {
  return prepareHost(options, {
    ...input,
    kind: 'create_issue',
    shown: `${title}\n\n${body}`.trim(),
    run: async (access, host) => {
      const address = await host.createIssue(access, { title, body });
      return { result: `Issue created: ${address}`, text: `Created: ${address}` };
    },
  });
}

interface IssueChange {
  number: number;
  comment: string;
  close: boolean;
}

export function prepareChangeIssue(
  options: ServiceOptions,
  { number, comment, close, ...input }: Input & IssueChange,
): PreparedAction {
  const issue = `issue ${String(number)}`;
  return prepareHost(options, {
    ...input,
    kind: 'change_issue',
    shown: `${close ? `Comment on ${issue}, then close it` : `Comment on ${issue}`}\n\n${comment}`,
    run: async (access, host) => {
      const address = await host.commentIssue(access, number, comment);
      const result = `Commented: ${address}`;
      if (!close) return { result, text: result };
      try {
        await host.closeIssue(access, number);
        return { result: `${result}, closed`, text: `${result}. The issue is closed.` };
      } catch {
        // Said apart, so the agent does not comment a second time.
        return { result: `${result}, not closed`, text: `${result}. Closing it did not work.` };
      }
    },
  });
}

export function prepareOpenPullRequest(
  options: ServiceOptions,
  { title, body, base, ...input }: Input & { title: string; body: string; base: string },
): PreparedAction {
  const head = options.branch;
  return prepareHost(options, {
    ...input,
    kind: 'open_pull_request',
    shown: `${head} → ${base}\n\n${title}\n\n${body}`.trim(),
    run: async (access, host) => {
      const pullRequest = { title, body, head, base };
      const address = await host.openPullRequest(access, pullRequest);
      return { result: `Pull request opened: ${address}`, text: `Opened: ${address}` };
    },
  });
}
