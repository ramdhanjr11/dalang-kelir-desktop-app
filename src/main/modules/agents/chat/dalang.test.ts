import { beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../../../test/create-agent-setup';
import type { FakeSession } from '../../../test/fake-agent-provider';

let setup: ReturnType<typeof createAgentSetup>;

beforeEach(() => {
  setup = createAgentSetup();
});

function sessionAt(index: number): FakeSession {
  const session = setup.provider.sessions.at(index);
  if (!session) throw new Error('This session was not opened.');
  return session;
}

const say = (text: string) => {
  setup.dalang.say(setup.projectId, text);
};
const read = () => setup.dalang.read(setup.projectId);
const textsOf = () =>
  read().messages.map((message) => {
    if ('text' in message) return message.text;
    return 'failure' in message ? message.failure : message.steps.length;
  });

const card = (title: string, kind: 'issue' | 'todo') => ({
  title,
  description: '',
  kind,
  priority: 'medium',
});

it('turns one message into an issue and a todo', async () => {
  say('checkout error on mobile, add price filter');
  const dalang = sessionAt(0);
  await dalang.useAppTool('add_task', card('Checkout error on mobile', 'issue'));
  await dalang.useAppTool('add_task', card('Add price filter', 'todo'));
  expect(setup.board.read(setup.projectId).tasks).toMatchObject([
    { title: 'Checkout error on mobile', status: 'issue', source: { by: 'Dalang' } },
    { title: 'Add price filter', status: 'todo' },
  ]);
});

it('answers messages one at a time', () => {
  say('First');
  say('Second');
  const dalang = sessionAt(0);
  expect(read().isThinking).toBe(true);
  expect(dalang.received).toEqual(['First']);
  dalang.emit({ type: 'said', text: 'Answer' });
  dalang.emit({ type: 'turn_ended', costUsd: 0.1 });
  expect(dalang.received).toEqual(['First', 'Second']);
  dalang.emit({ type: 'turn_ended', costUsd: 0.2 });
  expect(read().isThinking).toBe(false);
  expect(textsOf()).toEqual(['First', 'Second', 'Answer']);
});

it('starts an agent on a todo and hears how it went', async () => {
  say('Add a price filter');
  const dalang = sessionAt(0);
  const taskId = await dalang.useAppTool('add_task', card('Price filter', 'todo'));
  expect(await dalang.useAppTool('start_task', { task_id: taskId })).toBe(
    'Started. The agent is Bima.',
  );
  dalang.emit({ type: 'turn_ended', costUsd: 0.1 });

  const agent = sessionAt(1);
  await agent.useAppTool('finish_task', {
    summary: 'The filter works',
    did: 'Changed the page.',
    result: 'It works as asked.',
  });
  agent.emit({ type: 'turn_ended', costUsd: 0.1 });
  await vi.waitFor(() => {
    expect(dalang.received.at(-1)).toContain('The filter works');
  });
});

it('cannot start an issue the user has not approved', async () => {
  say('Look at the cart');
  const taskId = await sessionAt(0).useAppTool('add_task', card('Cart crash', 'issue'));
  const answer = await sessionAt(0).useAppTool('start_task', { task_id: taskId });
  expect(answer).toMatch(/^Refused/);
  expect(setup.provider.sessions).toHaveLength(1);
});

it('may read the project but not change it', async () => {
  say('Hello');
  const dalang = sessionAt(0);
  expect(await dalang.useBuiltInTool('Read', { file_path: 'readme.md' })).toEqual({
    allowed: true,
  });
  for (const tool of ['Write', 'Edit', 'Bash']) {
    const answer = await dalang.useBuiltInTool(tool, { file_path: 'readme.md', command: 'x' });
    expect(answer.allowed, tool).toBe(false);
  }
});

it('keeps the chat and the session after a restart', () => {
  say('Hello');
  sessionAt(0).emit({ type: 'said', text: 'Hi' });
  setup = createAgentSetup(setup.database);
  expect(read()).toMatchObject({
    isThinking: false,
    messages: [{ text: 'Hello' }, { text: 'Hi' }],
  });
  say('Go on');
  expect(sessionAt(0).options.resume).toBe('session-1');
  expect(sessionAt(0).received).toEqual(['Go on']);
});

it('keeps what Dalang did, as one entry until it says something', () => {
  say('How is it going?');
  const dalang = sessionAt(0);
  dalang.emit({ type: 'used_tool', tool: 'read_board', detail: '' });
  dalang.emit({ type: 'used_tool', tool: 'Read', detail: 'cart.ts' });
  dalang.emit({ type: 'said', text: 'Fine' });
  dalang.emit({ type: 'used_tool', tool: 'Grep', detail: 'price' });
  setup = createAgentSetup(setup.database);
  expect(textsOf()).toEqual(['How is it going?', 2, 'Fine', 1]);
  expect(read().messages[1]).toMatchObject({
    from: 'work',
    steps: [
      { tool: 'read_board', detail: '' },
      { tool: 'Read', detail: 'cart.ts' },
    ],
  });
});

it('tells a new session what was said when the old one is gone', async () => {
  say('Call me Ram');
  sessionAt(0).emit({ type: 'used_tool', tool: 'read_board', detail: '' });
  sessionAt(0).emit({ type: 'said', text: 'Sure' });
  setup = createAgentSetup(setup.database);
  setup.provider.canResume = false;
  say('What is my name?');
  await vi.waitFor(() => {
    expect(setup.provider.sessions).toHaveLength(2);
  });
  expect(sessionAt(1).options.resume).toBeUndefined();
  expect(sessionAt(1).received[0]).toMatch(
    /User: Call me Ram\n\nYou: Sure\n[\s\S]*What is my name\?$/,
  );
  expect(textsOf()).not.toContain('history_missing');
});

it('shows a failure and works again with the next message', () => {
  say('Hello');
  sessionAt(0).emit({ type: 'failed', reason: 'signed_out', detail: 'Not signed in' });
  expect(read().isThinking).toBe(false);
  expect(textsOf()).toEqual(['Hello', 'signed_out']);
  say('Again');
  expect(sessionAt(-1).received).toEqual(['Again']);
});

it('tells what is being written without storing it', () => {
  const drafts: (string | undefined)[] = [];
  setup.dalang.onDraft(({ text }) => drafts.push(text));
  say('Hello');
  const dalang = sessionAt(0);
  dalang.emit({ type: 'draft_started' });
  dalang.emit({ type: 'drafted', text: 'Lost' });
  dalang.emit({ type: 'draft_started' });
  dalang.emit({ type: 'drafted', text: 'Good ' });
  dalang.emit({ type: 'drafted', text: 'morning' });
  expect(drafts).toEqual(['Lost', 'Good ', 'Good morning']);
  expect(textsOf()).toEqual(['Hello']);
});

it('knows how full the context is, until another model starts', () => {
  say('Hello');
  expect(read().contextPercent).toBeUndefined();
  sessionAt(0).emit({ type: 'context_used', percent: 48 });
  sessionAt(0).emit({ type: 'turn_ended', costUsd: 0.1 });
  expect(read().contextPercent).toBe(48);
  setup.dalang.handOver(setup.projectId).catch(() => undefined);
  expect(read().contextPercent).toBeUndefined();
});

it('stops an answer, keeps what was written and goes on in the same session', () => {
  say('Hello');
  say('And then?');
  const dalang = sessionAt(0);
  dalang.emit({ type: 'drafted', text: 'Good mor' });
  setup.dalang.interrupt(setup.projectId);
  setup.dalang.interrupt(setup.projectId);
  expect(dalang.isInterrupted).toBe(true);
  dalang.emit({ type: 'failed', reason: 'stopped_unexpectedly', detail: 'Interrupted' });
  dalang.emit({ type: 'turn_ended', costUsd: 0.4 });
  expect(read().messages.at(-1)).toMatchObject({ text: 'Good mor', isStopped: true });
  expect(textsOf()).toEqual(['Hello', 'And then?', 'Good mor']);
  expect(setup.spending.read(setup.projectId)).toBe(0.4);
  expect(dalang.received).toEqual(['Hello', 'And then?']);
  expect(setup.provider.sessions).toHaveLength(1);
});

it('ends the session when it does not react to a stop', async () => {
  vi.useFakeTimers();
  say('Hello');
  setup.dalang.interrupt(setup.projectId);
  expect(read().isThinking).toBe(true);
  await vi.advanceTimersByTimeAsync(5_000);
  vi.useRealTimers();
  expect(sessionAt(0).isStopped).toBe(true);
  expect(read().isThinking).toBe(false);
  say('Again');
  expect(sessionAt(-1).options.resume).toBe('session-1');
});

it('stops thinking with Stop all', async () => {
  say('Hello');
  await setup.dalang.stopAll();
  expect(sessionAt(0).isStopped).toBe(true);
  expect(read().isThinking).toBe(false);
});
