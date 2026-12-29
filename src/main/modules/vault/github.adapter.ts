import { z } from 'zod';

const LONGEST_WAIT = 30_000;
const API = 'https://api.github.com';

export interface GitHubIssue {
  number: number;
  title: string;
  body: string;
}

export interface PullRequest {
  title: string;
  body: string;
  /** The branch with the work. */
  head: string;
  /** The branch that it should go into. */
  base: string;
}

/** For one request: whose key, and which repository, such as `owner/name`. */
export interface GitHubAccess {
  key: string;
  repository: string;
  signal?: AbortSignal;
}

export interface GitHub {
  readLogin: (key: string) => Promise<string>;
  /** The newest open ones. */
  listIssues: (access: GitHubAccess) => Promise<GitHubIssue[]>;
  readIssue: (access: GitHubAccess, number: number) => Promise<GitHubIssue>;
  /** Gives the address of what was made. */
  createIssue: (access: GitHubAccess, issue: { title: string; body: string }) => Promise<string>;
  /** Gives the address of the comment. */
  commentIssue: (access: GitHubAccess, number: number, body: string) => Promise<string>;
  closeIssue: (access: GitHubAccess, number: number) => Promise<void>;
  openPullRequest: (access: GitHubAccess, pullRequest: PullRequest) => Promise<string>;
}

/** GitHub said no. The status is 0 when it could not be reached. */
export class GitHubError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'GitHubError';
  }
}

const issueSchema = z.object({
  number: z.int().positive(),
  title: z.string(),
  body: z.string().nullish(),
  /** GitHub counts pull requests as issues too. */
  pull_request: z.unknown().optional(),
});
const madeSchema = z.object({ html_url: z.string() });
const refusalSchema = z.object({
  message: z.string(),
  errors: z.array(z.object({ message: z.string().optional() })).optional(),
});

const toIssue = ({ number, title, body }: z.infer<typeof issueSchema>): GitHubIssue => ({
  number,
  title,
  body: body ?? '',
});

async function readRefusal(response: Response): Promise<GitHubError> {
  const parsed = refusalSchema.safeParse(await response.json().catch(() => undefined));
  const details = parsed.data?.errors?.flatMap(({ message }) => message ?? []) ?? [];
  const message = [parsed.data?.message ?? 'No reason given.', ...details].join(' ');
  return new GitHubError(response.status, message);
}

type Fetch = (url: string, options: RequestInit) => Promise<Response>;

interface CallAccess extends Omit<GitHubAccess, 'repository'> {
  /** For a request with content. */
  method?: 'POST' | 'PATCH';
}

function createCaller(fetch: Fetch) {
  return async (path: string, access: CallAccess, body?: unknown) => {
    const { key, signal, method = 'POST' } = access;
    const limit = AbortSignal.timeout(LONGEST_WAIT);
    const response = await fetch(`${API}${path}`, {
      method: body ? method : 'GET',
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${key}`,
        'x-github-api-version': '2022-11-28',
      },
      // The key must never follow to another address.
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, limit]) : limit,
      ...(body ? { body: JSON.stringify(body) } : {}),
    }).catch(() => {
      // The reason may hold parts of the request, so it goes no further.
      throw new GitHubError(0, 'GitHub could not be reached.');
    });
    if (!response.ok) throw await readRefusal(response);
    const answer: unknown = await response.json();
    return answer;
  };
}

export function createGitHub(fetch: Fetch): GitHub {
  const call = createCaller(fetch);
  const inRepository = ({ repository }: GitHubAccess, path: string) =>
    `/repos/${repository}/${path}`;

  return {
    readLogin: async (key) =>
      z.object({ login: z.string().min(1) }).parse(await call('/user', { key })).login,
    listIssues: async (access) => {
      const path = inRepository(access, 'issues?state=open&per_page=50');
      const found = z.array(issueSchema).parse(await call(path, access));
      return found.filter((issue) => !issue.pull_request).map(toIssue);
    },
    readIssue: async (access, number) =>
      toIssue(
        issueSchema.parse(await call(inRepository(access, `issues/${String(number)}`), access)),
      ),
    createIssue: async (access, { title, body }) =>
      madeSchema.parse(await call(inRepository(access, 'issues'), access, { title, body }))
        .html_url,
    commentIssue: async (access, number, body) => {
      const path = inRepository(access, `issues/${String(number)}/comments`);
      return madeSchema.parse(await call(path, access, { body })).html_url;
    },
    closeIssue: async (access, number) => {
      const path = inRepository(access, `issues/${String(number)}`);
      await call(path, { ...access, method: 'PATCH' }, { state: 'closed' });
    },
    openPullRequest: async (access, { title, body, head, base }) =>
      madeSchema.parse(
        await call(inRepository(access, 'pulls'), access, { title, body, head, base }),
      ).html_url,
  };
}
