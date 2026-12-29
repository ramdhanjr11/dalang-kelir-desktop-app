import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../test/create-agent-setup';
import { KeepAwake } from '../modules/awake';
import type { Repositories } from '../platform/repository';
import { answerRequest, type Handlers } from './answer-request';
import { createHandlers } from './create-handlers';

let handlers: Handlers;
let hasRepository: boolean;
const createRepository = vi.fn<Repositories['create']>(() => Promise.resolve());
let setup: ReturnType<typeof createAgentSetup>;

beforeEach(() => {
  hasRepository = true;
  createRepository.mockClear();
  setup = createAgentSetup();
  handlers = createHandlers({
    ...setup,
    repositories: { exists: () => Promise.resolve(hasRepository), create: createRepository },
    chooseFolder: () => Promise.resolve(null),
    chooseKeyFile: () => Promise.resolve(null),
    backupFiles: { save: () => Promise.resolve(null), open: () => Promise.resolve(null) },
    copyText: () => Promise.resolve(),
    openTerminal: () => Promise.resolve(),
    closeApp: () => undefined,
    setNotices: () => undefined,
    keepAwake: new KeepAwake({ ...setup, stayAwake: () => undefined }),
    openLink: () => Promise.resolve(),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

it('adds a project and a task that the Board then shows', async () => {
  const added = await answerRequest(handlers, 'addProject', { name: ' Shop ', folder: 'C:/a' });
  if (!added.ok) throw new Error(added.reason);
  const projectId = added.value.id;
  const task = { projectId, title: 'Sign-in', description: '', status: 'issue', priority: 'low' };
  expect(await answerRequest(handlers, 'addTask', task)).toEqual({ ok: true, value: null });
  expect(await answerRequest(handlers, 'getBoard', { projectId })).toMatchObject({
    ok: true,
    value: { project: { name: 'Shop' }, doneCount: 0, tasks: [{ title: 'Sign-in' }] },
  });
});

it('asks what to do about a folder without a repository, before it adds anything', async () => {
  hasRepository = false;
  const project = { name: 'Shop', folder: 'C:/a' };
  const add = (input: object) => answerRequest(handlers, 'addProject', { ...project, ...input });
  expect(await add({})).toEqual({ ok: false, reason: 'no_repository' });
  expect(await add({ name: 'Store', repository: 'create' })).toMatchObject({
    reason: 'name_taken',
  });
  expect(createRepository).not.toHaveBeenCalled();
  expect(await add({ repository: 'create' })).toMatchObject({ ok: true });
  expect(createRepository).toHaveBeenCalledExactlyOnceWith('C:/a');
  expect(await add({ name: 'Notes', repository: 'none' })).toMatchObject({ ok: true });
  expect(createRepository).toHaveBeenCalledOnce();
});

it('explains an expected refusal', async () => {
  expect(await answerRequest(handlers, 'getBoard', { projectId: 'missing' })).toEqual({
    ok: false,
    reason: 'not_found',
  });
});

it('refuses content that does not fit the request, without details', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const input = { projectId: 'store', taskId: 'one', priority: 'urgent' };
  expect(await answerRequest(handlers, 'setPriority', input)).toEqual({
    ok: false,
    reason: 'failed',
  });
  expect(log).toHaveBeenCalledOnce();
});

it.each(['file:///C:/Windows/notepad.exe', 'javascript:alert(1)', 'ms-settings:', 'readme.md'])(
  'does not open %s, because it is not a web page',
  async (url) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await answerRequest(handlers, 'openLink', { url })).toMatchObject({ ok: false });
    const page = { url: 'https://example.com/a' };
    expect(await answerRequest(handlers, 'openLink', page)).toMatchObject({ ok: true });
  },
);

it('never makes commands automatic, whatever the UI asks', async () => {
  const added = await answerRequest(handlers, 'addProject', { name: 'Shop', folder: 'C:/a' });
  if (!added.ok) throw new Error(added.reason);
  const input = { projectId: added.value.id, action: 'command', level: 'auto' };
  expect(await answerRequest(handlers, 'setPermission', input)).toEqual({
    ok: false,
    reason: 'not_allowed',
  });
});

it('only calls the sign-in of Claude done when Claude Code says so', async () => {
  setup.provider.signedIn = false;
  const answer = await answerRequest(handlers, 'signInToClaude', undefined);
  expect(answer).toEqual({ ok: false, reason: 'sign_in_stopped' });
  setup.provider.signedIn = true;
  expect(await answerRequest(handlers, 'signInToClaude', undefined)).toMatchObject({ ok: true });
});
