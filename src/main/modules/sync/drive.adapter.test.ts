import { expect, it, vi } from 'vitest';
import { createDrive } from './drive.adapter';
import type { Fetch } from './google-sign-in.adapter';

const folder = { id: 'folder-1', name: 'Dalang Kelir' };
const file = { id: 'file-1', name: 'sync.json' };

/** Answers one request after the other. */
function setUp(...answers: unknown[]) {
  const fetch = vi.fn<Fetch>();
  answers.forEach((answer) => {
    fetch.mockResolvedValueOnce(
      answer instanceof Response ? answer : new Response(JSON.stringify(answer)),
    );
  });
  const read = (index: number) => {
    const [url = '', options] = fetch.mock.calls[index] ?? [];
    return { url: new URL(url), options };
  };
  return { fetch, read, files: createDrive(fetch)('pretend-token') };
}

it('lists every page of its own folder', async () => {
  const other = { id: 'file-2', name: 'computer-a.json' };
  const { files, read } = setUp(
    { files: [folder] },
    { files: [file], nextPageToken: 'more' },
    { files: [other] },
  );
  expect(await files.list()).toEqual([file, other]);
  expect(read(1).url.searchParams.get('q')).toBe("'folder-1' in parents and trashed = false");
  expect(read(2).url.searchParams.get('pageToken')).toBe('more');
  expect(read(0).options?.headers).toMatchObject({ authorization: 'Bearer pretend-token' });
  expect(read(0).url.href).not.toContain('pretend-token');
});

it('has no files while there is no folder', async () => {
  const { files, fetch } = setUp({ files: [] });
  expect(await files.list()).toEqual([]);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('makes the folder with the first file', async () => {
  const { files, read } = setUp({ files: [] }, { id: 'folder-1' }, { id: 'file-1' });
  await files.write('sync.json', '{"version":1}');
  expect(read(1).options?.body).toContain('application/vnd.google-apps.folder');
  const { url, options } = read(2);
  const body = options?.body as string;
  const line = /boundary=(.+)$/.exec(new Headers(options?.headers).get('content-type') ?? '')?.[1];
  expect(url.searchParams.get('uploadType')).toBe('multipart');
  expect(body.split(`--${line ?? '?'}`)).toHaveLength(4);
  expect(body).toContain('{"name":"sync.json","parents":["folder-1"]}');
  expect(body).toContain('\r\n\r\n{"version":1}\r\n');
});

it('replaces, reads and removes a file by its id', async () => {
  const { files, read } = setUp({ id: 'file-1' }, new Response('text'), new Response(null));
  await files.write('sync.json', 'new', 'file-1');
  expect(read(0).options).toMatchObject({ method: 'PATCH', body: 'new' });
  expect(await files.read('file-1')).toBe('text');
  await files.remove('file-1');
  expect(read(2).options?.method).toBe('DELETE');
});

it.each([
  [401, 'google_signed_out'],
  [403, 'google_refused'],
  [404, 'sync_missing'],
  [429, 'google_offline'],
  [500, 'google_offline'],
])('understands the status %i', async (status, reason) => {
  const { files } = setUp(new Response('{}', { status }));
  await expect(files.list()).rejects.toThrow(reason);
});
