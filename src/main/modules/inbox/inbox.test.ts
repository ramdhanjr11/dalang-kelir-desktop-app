import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../../test/create-agent-setup';

let setup: ReturnType<typeof createAgentSetup>;

const setTime = (day: number, hours: number) => {
  vi.setSystemTime(new Date(2026, 0, day, hours));
};
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  setTime(5, 8);
  setup = createAgentSetup();
});
afterEach(() => {
  vi.useRealTimers();
});

const options = [{ label: 'Blue', detail: 'Like the logo.', isBest: true }];

async function askSomething(title = 'Button') {
  const ref = setup.addTask(title);
  await setup.supervisor.start(ref);
  const session = setup.provider.sessions.at(-1);
  await session?.useAppTool('ask_user', { question: 'Which colour?', options });
  session?.emit({ type: 'turn_ended', costUsd: 0 });
  await vi.waitFor(() => {
    expect(setup.board.get(ref).status).toBe('needs_you');
  });
  return ref;
}

const kinds = () => setup.inbox.read().waiting.map(({ kind }) => kind);

it('lists every project, what waits longest first and ideas last', async () => {
  setup.addTask('An idea', { status: 'issue' });
  setTime(5, 9);
  await askSomething();
  const { id: projectId } = setup.projects.add({ name: 'Blog', folder: '/blog' });
  setup.board.add(projectId, {
    title: 'Another idea',
    description: '',
    status: 'issue',
    priority: 'low',
    source: { kind: 'local', by: 'you' },
  });
  const { waiting } = setup.inbox.read();
  expect(waiting.map(({ kind, project }) => [kind, project.name])).toEqual([
    ['question', 'Store'],
    ['idea', 'Store'],
    ['idea', 'Blog'],
  ]);
});

it('keeps the question and the suggested answers until the agent goes on', async () => {
  const ref = await askSomething();
  expect(setup.inbox.read().waiting).toMatchObject([
    { kind: 'question', task: { options, stop: { reason: 'asked', detail: 'Which colour?' } } },
  ]);
  await setup.supervisor.start(ref, 'Blue');
  expect(setup.board.get(ref).options).toBeUndefined();
  expect(setup.inbox.read()).toMatchObject({
    waiting: [],
    answered: [{ title: 'Button', projectName: 'Store', answer: 'told', text: 'Blue' }],
  });
});

it('gives a new question of the same task a new id', async () => {
  const ref = await askSomething();
  const [first] = setup.inbox.read().waiting;
  setTime(5, 10);
  await setup.supervisor.start(ref, 'Blue');
  setup.provider.sessions.at(-1)?.emit({ type: 'said', text: 'And how large?' });
  setup.provider.sessions.at(-1)?.emit({ type: 'turn_ended', costUsd: 0 });
  await vi.waitFor(() => {
    expect(kinds()).toEqual(['question']);
  });
  expect(setup.inbox.read().waiting[0]?.id).not.toBe(first?.id);
});

it('shows a permission with its exact action, and then the decision', async () => {
  setup.permissions.set(setup.projectId, 'command', 'ask');
  const ref = setup.addTask('Tests');
  await setup.supervisor.start(ref);
  const session = setup.provider.sessions.at(-1);
  const answer = session?.useAppTool('run_command', { command: 'npm test', reason: 'To check.' });
  await vi.waitFor(() => {
    expect(kinds()).toEqual(['permission']);
  });
  const [item] = setup.inbox.read().waiting;
  expect(item).toMatchObject({ task: { pendingAction: { id: item?.id, command: 'npm test' } } });
  setup.broker.decide(ref, { actionId: item?.id ?? '', isApproved: false, message: 'Not now' });
  await answer;
  expect(setup.inbox.read()).toMatchObject({
    waiting: [],
    answered: [{ title: 'Tests', answer: 'denied', text: 'Not now' }],
  });
});

it('asks about a schedule only when it cannot go on by itself', () => {
  const plan = { title: 'Check issues', description: '', days: [1], time: '09:00' };
  setup.schedules.add(setup.projectId, { kind: 'repeat', ...plan });
  expect(kinds()).toEqual([]);
  setTime(5, 12);
  setup.schedules.recover();
  expect(setup.inbox.read().waiting).toMatchObject([
    { kind: 'schedule', schedule: { title: 'Check issues', waiting: { reason: 'missed' } } },
  ]);
  const [schedule] = setup.schedules.read(setup.projectId);
  setup.schedules.skip(setup.projectId, schedule?.id ?? '');
  expect(setup.inbox.read()).toMatchObject({
    waiting: [],
    answered: [{ title: 'Check issues', answer: 'skipped' }],
  });
});

it('forgets the answers of yesterday and reads the rest again after a restart', () => {
  const ref = setup.addTask('An idea', { status: 'issue' });
  setup.board.move(ref, 'todo');
  setup = createAgentSetup(setup.database);
  expect(setup.inbox.read().answered).toMatchObject([{ title: 'An idea', answer: 'moved' }]);
  setTime(6, 8);
  expect(setup.inbox.read().answered).toEqual([]);
});
