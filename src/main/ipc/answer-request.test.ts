import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createProjectService } from '../modules/projects';
import { createAgentSetup } from '../test/create-agent-setup';
import { createMemoryBus } from '../test/create-memory-bus';
import { answerRequest, type Handlers } from './answer-request';
import { createHandlers } from './create-handlers';

let handlers: Handlers;

beforeEach(() => {
  const { board, supervisor, dalang, work, broker, permissions } = createAgentSetup();
  const projects = createProjectService({ bus: createMemoryBus(), isFolder: () => true });
  handlers = createHandlers({
    projects,
    board,
    supervisor,
    dalang,
    work,
    broker,
    permissions,
    chooseFolder: () => Promise.resolve(null),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

it('adds a project and a task that the Board then shows', async () => {
  const added = await answerRequest(handlers, 'addProject', { name: ' Store ', folder: 'C:/a' });
  if (!added.ok) throw new Error(added.reason);
  const projectId = added.value.id;
  const task = { projectId, title: 'Sign-in', description: '', status: 'issue', priority: 'low' };
  expect(await answerRequest(handlers, 'addTask', task)).toEqual({ ok: true, value: null });
  expect(await answerRequest(handlers, 'getBoard', { projectId })).toMatchObject({
    ok: true,
    value: { project: { name: 'Store' }, doneCount: 0, tasks: [{ title: 'Sign-in' }] },
  });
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

it('never makes commands automatic, whatever the UI asks', async () => {
  const added = await answerRequest(handlers, 'addProject', { name: 'Store', folder: 'C:/a' });
  if (!added.ok) throw new Error(added.reason);
  const input = { projectId: added.value.id, action: 'command', level: 'auto' };
  expect(await answerRequest(handlers, 'setPermission', input)).toEqual({
    ok: false,
    reason: 'not_allowed',
  });
});
