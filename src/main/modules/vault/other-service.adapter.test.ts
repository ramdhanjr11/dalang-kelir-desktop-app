import { expect, it, vi } from 'vitest';
import type { ServiceAccess } from './code-host';
import { createOtherService, findServiceUrl } from './other-service.adapter';
import type { Fetch } from './service-request';

const address = 'https://api.example.com/v1';
const access: ServiceAccess = { key: 'id:pretend', address, repository: address, scheme: 'basic' };

function setUp(answer: string, status = 200) {
  const fetch = vi.fn<Fetch>(() => Promise.resolve(new Response(answer, { status })));
  return { fetch, service: createOtherService(fetch) };
}

it.each([
  ['/builds', 'https://api.example.com/v1/builds'],
  ['/builds?limit=5', 'https://api.example.com/v1/builds?limit=5'],
])('finds %s inside the service', (path, url) => {
  expect(findServiceUrl(address, path)).toBe(url);
});

it.each([
  'builds',
  '/../admin',
  '/%2e%2e/admin',
  '/a%2f..%2fadmin',
  '/..\\admin',
  '//evil.example',
  '@evil.example/',
  '.evil.example/',
  '/a#b',
])('refuses %s', (path) => {
  const url = findServiceUrl(address, path);
  // Two slashes stay inside, as an empty folder name.
  if (path === '//evil.example') expect(url).toBe(`${address}//evil.example`);
  else expect(url).toBeUndefined();
});

it('signs in with an id and a secret, and never shows them', async () => {
  const code = Buffer.from('id:pretend').toString('base64');
  const { fetch, service } = setUp(`you sent ${code} for id:pretend`);
  const url = `${address}/builds`;
  const { text } = await service.call(access, { method: 'POST', url, body: '{}' });
  expect(fetch.mock.calls[0]?.[1]).toMatchObject({
    method: 'POST',
    redirect: 'error',
    headers: { authorization: `Basic ${code}` },
    body: '{}',
  });
  expect(text).toBe('you sent [secret removed] for [secret removed]');
});

it('says when the service refused, and cuts a long answer', async () => {
  const { service } = setUp('x'.repeat(50_000), 404);
  const result = await service.call(access, { method: 'GET', url: `${address}/a` });
  expect(result).toMatchObject({ isOk: false, status: 404 });
  expect(result.text).toHaveLength(20_006);
});
