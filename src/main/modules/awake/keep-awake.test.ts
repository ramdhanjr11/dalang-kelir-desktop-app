import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../../test/create-agent-setup';
import { KeepAwake } from '.';

const stayAwake = vi.fn<(isNeeded: boolean) => void>();
let setup: ReturnType<typeof createAgentSetup>;
let keepAwake: KeepAwake;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  setup = createAgentSetup();
  keepAwake = new KeepAwake({ ...setup, stayAwake });
  keepAwake.set({ projectsOff: [] });
});
afterEach(() => {
  keepAwake.close();
  vi.useRealTimers();
});

const settle = () => vi.advanceTimersByTimeAsync(1_000);
const lastAnswer = () => stayAwake.mock.lastCall?.[0];

async function start(projectId = setup.projectId) {
  const ref = { ...setup.addTask('Sign-in'), projectId };
  if (projectId !== setup.projectId) {
    const source = { kind: 'local', by: 'you' } as const;
    const task = { title: 'Other', description: '', status: 'todo', priority: 'low' } as const;
    ref.taskId = setup.board.add(projectId, { ...task, source });
  }
  await setup.supervisor.start(ref);
  await settle();
  const session = setup.provider.sessions.at(-1);
  if (!session) throw new Error('No agent started.');
  return { ref, session };
}

it('stays awake while an agent works and stops when it is paused', async () => {
  expect(stayAwake).not.toHaveBeenCalled();
  const { ref } = await start();
  expect(stayAwake.mock.calls).toEqual([[true]]);
  expect(keepAwake.isFor(setup.projectId)).toBe(true);
  await setup.supervisor.pause(ref);
  await settle();
  expect(stayAwake.mock.calls).toEqual([[true], [false]]);
  expect(keepAwake.isFor(setup.projectId)).toBe(false);
});

it('does not stay awake for a task that waits for the user', async () => {
  const { session } = await start();
  session.emit({ type: 'said', text: 'Which colour?' });
  session.emit({ type: 'turn_ended', costUsd: 0 });
  await settle();
  expect(lastAnswer()).toBe(false);
});

it('does not stay awake after an agent has failed', async () => {
  const { session } = await start();
  session.emit({ type: 'failed', reason: 'stopped_unexpectedly', detail: '' });
  await settle();
  expect(lastAnswer()).toBe(false);
});

it('stays awake until the last project is done', async () => {
  const other = setup.projects.add({ name: 'Blog', folder: resolve('/blog') }).id;
  const first = await start();
  const second = await start(other);
  await setup.supervisor.pause(first.ref);
  await settle();
  expect(keepAwake.isFor(setup.projectId)).toBe(false);
  expect(keepAwake.isFor(other)).toBe(true);
  expect(lastAnswer()).toBe(true);
  await setup.supervisor.pause(second.ref);
  await settle();
  expect(lastAnswer()).toBe(false);
});

it('stays awake while Dalang thinks, because it may start the next task', async () => {
  setup.dalang.say(setup.projectId, 'Split this up', []);
  await settle();
  expect(lastAnswer()).toBe(true);
  await setup.dalang.stopAll();
  await settle();
  expect(lastAnswer()).toBe(false);
});

it('follows the choice of a project at once', async () => {
  const listener = vi.fn();
  keepAwake.onChange(listener);
  await start();
  keepAwake.set({ projectsOff: [setup.projectId] });
  expect(lastAnswer()).toBe(false);
  keepAwake.set({ projectsOff: [] });
  expect(lastAnswer()).toBe(true);
  expect(listener).toHaveBeenCalledTimes(3);
});

it('takes the request back when the app closes', async () => {
  await start();
  keepAwake.close();
  expect(lastAnswer()).toBe(false);
});
