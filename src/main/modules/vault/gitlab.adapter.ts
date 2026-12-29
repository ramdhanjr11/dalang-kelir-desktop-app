import { z } from 'zod';
import type { CodeHost, HostIssue, ServiceAccess } from './code-host';
import { sendRequest, ServiceError, type Fetch } from './service-request';

const issueSchema = z.object({
  /** The number inside the project. `id` is another one. */
  iid: z.int().positive(),
  title: z.string(),
  description: z.string().nullish(),
});
const madeSchema = z.object({ web_url: z.string() });
/** GitLab sends a text, or a list of problems per field. */
const refusalSchema = z.object({ message: z.unknown().optional(), error: z.string().optional() });

const toIssue = ({ iid, title, description }: z.infer<typeof issueSchema>): HostIssue => ({
  number: iid,
  title,
  body: description ?? '',
});

async function readRefusal(response: Response): Promise<ServiceError> {
  const { data } = refusalSchema.safeParse(await response.json().catch(() => undefined));
  const message = data?.message ?? data?.error ?? 'No reason given.';
  const text = typeof message === 'string' ? message : JSON.stringify(message);
  return new ServiceError(response.status, text);
}

interface Content {
  body: unknown;
  method?: 'POST' | 'PUT';
}

function createCaller(fetch: Fetch) {
  return async (
    path: string,
    access: Pick<ServiceAccess, 'key' | 'address' | 'signal'>,
    content?: Content,
  ) => {
    const response = await sendRequest(fetch, {
      url: `${access.address}/api/v4${path}`,
      access: { ...access, scheme: 'bearer' },
      ...(content && { method: content.method ?? 'POST', body: JSON.stringify(content.body) }),
    });
    if (!response.ok) throw await readRefusal(response);
    const answer: unknown = await response.json();
    return answer;
  };
}

export function createGitLab(fetch: Fetch): CodeHost {
  const call = createCaller(fetch);
  const inProject = ({ repository }: ServiceAccess, path: string) =>
    `/projects/${encodeURIComponent(repository)}/${path}`;

  return {
    readLogin: async (access) =>
      z.object({ username: z.string().min(1) }).parse(await call('/user', access)).username,
    listIssues: async (access) => {
      const path = inProject(access, 'issues?state=opened&per_page=50');
      return z
        .array(issueSchema)
        .parse(await call(path, access))
        .map(toIssue);
    },
    readIssue: async (access, number) =>
      toIssue(issueSchema.parse(await call(inProject(access, `issues/${String(number)}`), access))),
    createIssue: async (access, { title, body: description }) => {
      const body = { title, description };
      return madeSchema.parse(await call(inProject(access, 'issues'), access, { body })).web_url;
    },
    commentIssue: async (access, number, body) => {
      const path = inProject(access, `issues/${String(number)}/notes`);
      const { id } = z.object({ id: z.int() }).parse(await call(path, access, { body: { body } }));
      const { address, repository } = access;
      return `${address}/${repository}/-/issues/${String(number)}#note_${String(id)}`;
    },
    closeIssue: async (access, number) => {
      const path = inProject(access, `issues/${String(number)}`);
      await call(path, access, { method: 'PUT', body: { state_event: 'close' } });
    },
    openPullRequest: async (access, { title, body: description, head, base }) => {
      const body = { title, description, source_branch: head, target_branch: base };
      return madeSchema.parse(await call(inProject(access, 'merge_requests'), access, { body }))
        .web_url;
    },
  };
}
