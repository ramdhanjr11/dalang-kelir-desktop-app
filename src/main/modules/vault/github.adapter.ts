import { z } from 'zod';
import type { CodeHost, HostIssue, ServiceAccess } from './code-host';
import { sendRequest, ServiceError, type Fetch, type ServiceRequest } from './service-request';

const API = 'https://api.github.com';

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

const toIssue = ({ number, title, body }: z.infer<typeof issueSchema>): HostIssue => ({
  number,
  title,
  body: body ?? '',
});

async function readRefusal(response: Response): Promise<ServiceError> {
  const parsed = refusalSchema.safeParse(await response.json().catch(() => undefined));
  const details = parsed.data?.errors?.flatMap(({ message }) => message ?? []) ?? [];
  const message = [parsed.data?.message ?? 'No reason given.', ...details].join(' ');
  return new ServiceError(response.status, message);
}

interface Content {
  body: unknown;
  method?: 'POST' | 'PATCH';
}

function createCaller(fetch: Fetch) {
  return async (path: string, access: ServiceRequest['access'], content?: Content) => {
    const response = await sendRequest(fetch, {
      url: `${API}${path}`,
      access: { ...access, scheme: 'bearer' },
      headers: { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
      ...(content && { method: content.method ?? 'POST', body: JSON.stringify(content.body) }),
    });
    if (!response.ok) throw await readRefusal(response);
    const answer: unknown = await response.json();
    return answer;
  };
}

export function createGitHub(fetch: Fetch): CodeHost {
  const call = createCaller(fetch);
  const inRepository = ({ repository }: ServiceAccess, path: string) =>
    `/repos/${repository}/${path}`;

  return {
    readLogin: async (access) =>
      z.object({ login: z.string().min(1) }).parse(await call('/user', access)).login,
    listIssues: async (access) => {
      const path = inRepository(access, 'issues?state=open&per_page=50');
      const found = z.array(issueSchema).parse(await call(path, access));
      return found.filter((issue) => !issue.pull_request).map(toIssue);
    },
    readIssue: async (access, number) =>
      toIssue(
        issueSchema.parse(await call(inRepository(access, `issues/${String(number)}`), access)),
      ),
    createIssue: async (access, body) =>
      madeSchema.parse(await call(inRepository(access, 'issues'), access, { body })).html_url,
    commentIssue: async (access, number, body) => {
      const path = inRepository(access, `issues/${String(number)}/comments`);
      return madeSchema.parse(await call(path, access, { body: { body } })).html_url;
    },
    closeIssue: async (access, number) => {
      const path = inRepository(access, `issues/${String(number)}`);
      await call(path, access, { method: 'PATCH', body: { state: 'closed' } });
    },
    openPullRequest: async (access, body) =>
      madeSchema.parse(await call(inRepository(access, 'pulls'), access, { body })).html_url,
  };
}
