import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { Refusal } from '../../refusal';
import type { Fetch } from './google-sign-in.adapter';

const FILES = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER_NAME = 'Dalang Kelir';
const FOLDER_TYPE = 'application/vnd.google-apps.folder';
const LONGEST_WAIT = 60_000;

export interface CloudFile {
  id: string;
  name: string;
}

/** The files of the app at a storage service. Everything in them is already encrypted. */
export interface CloudFiles {
  list: () => Promise<CloudFile[]>;
  read: (id: string) => Promise<string>;
  /** Makes a new file, or replaces the one with this id. */
  write: (name: string, text: string, id?: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

/** Opens the folder of the app for the Google account that this token belongs to. */
export type OpenDrive = (token: string) => CloudFiles;

const madeSchema = z.object({ id: z.string().min(1) });
const listSchema = z.object({
  files: z.array(z.object({ id: z.string().min(1), name: z.string() })),
  nextPageToken: z.string().optional(),
});

function toRefusal(status: number): Refusal {
  if (status === 401) return new Refusal('google_signed_out');
  if (status === 404) return new Refusal('sync_missing');
  return new Refusal(status === 429 || status >= 500 ? 'google_offline' : 'google_refused');
}

interface CallOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

function createCaller(fetch: Fetch, token: string) {
  return async (url: string, options: CallOptions = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: { ...options.headers, authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(LONGEST_WAIT),
    }).catch(() => {
      // The reason may hold parts of the request, so it goes no further.
      throw new Refusal('google_offline');
    });
    if (!response.ok) throw toRefusal(response.status);
    return response;
  };
}
type Call = ReturnType<typeof createCaller>;

async function findFiles(call: Call, query: string): Promise<CloudFile[]> {
  const found: CloudFile[] = [];
  let pageToken: string | undefined;
  do {
    const search = new URLSearchParams({
      q: `${query} and trashed = false`,
      orderBy: 'createdTime',
      pageSize: '1000',
      fields: 'nextPageToken, files(id, name)',
      ...(pageToken && { pageToken }),
    });
    const page = listSchema.parse(await (await call(`${FILES}?${search.toString()}`)).json());
    found.push(...page.files);
    pageToken = page.nextPageToken;
  } while (pageToken);
  return found;
}

const sendJson = (content: unknown): CallOptions => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(content),
});

/** The name and the content travel in one request, so there is never an empty file. */
function sendFile(details: unknown, text: string): CallOptions {
  const line = randomUUID();
  const json = 'content-type: application/json; charset=UTF-8';
  const parts = [json, '', JSON.stringify(details), `--${line}`, json, '', text];
  return {
    method: 'POST',
    headers: { 'content-type': `multipart/related; boundary=${line}` },
    body: [`--${line}`, ...parts, `--${line}--`].join('\r\n'),
  };
}

export function createDrive(fetch: Fetch): OpenDrive {
  return (token) => {
    const call = createCaller(fetch, token);
    const findFolder = async () => {
      const query = `name = '${FOLDER_NAME}' and mimeType = '${FOLDER_TYPE}'`;
      return (await findFiles(call, query))[0]?.id;
    };
    const makeFolder = async () => {
      const made = await call(FILES, sendJson({ name: FOLDER_NAME, mimeType: FOLDER_TYPE }));
      return madeSchema.parse(await made.json()).id;
    };
    return {
      list: async () => {
        const folder = await findFolder();
        return folder ? findFiles(call, `'${folder}' in parents`) : [];
      },
      read: async (id) => (await call(`${FILES}/${id}?alt=media`)).text(),
      write: async (name, text, id) => {
        if (id) {
          const headers = { 'content-type': 'application/json' };
          await call(`${UPLOAD}/${id}?uploadType=media`, { method: 'PATCH', headers, body: text });
          return;
        }
        const parents = [(await findFolder()) ?? (await makeFolder())];
        await call(`${UPLOAD}?uploadType=multipart`, sendFile({ name, parents }, text));
      },
      remove: async (id) => {
        await call(`${FILES}/${id}`, { method: 'DELETE' });
      },
    };
  };
}
