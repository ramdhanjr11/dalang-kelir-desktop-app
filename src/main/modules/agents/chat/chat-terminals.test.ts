import { beforeEach, expect, it, vi } from 'vitest';
import { defaultRules } from '../../../../shared/rules';
import { createAgentSetup } from '../../../test/create-agent-setup';

let setup: ReturnType<typeof createAgentSetup>;
beforeEach(() => {
  setup = createAgentSetup();
});

const open = async () => {
  await setup.dalang.openTerminal(setup.projectId);
  const terminal = setup.provider.terminals.at(-1);
  if (!terminal) throw new Error('No terminal was opened.');
  return terminal;
};
const read = () => setup.dalang.read(setup.projectId);
const texts = () => read().messages.map((message) => ('text' in message ? message.text : ''));

it('goes on with the same conversation and brings it back', async () => {
  const { dalang, projectId, provider } = setup;
  dalang.say(projectId, 'Hello');
  provider.sessions[0]?.emit({ type: 'said', text: 'Hi' });
  provider.sessions[0]?.emit({ type: 'turn_ended', costUsd: 0.1 });
  const { options, close } = await open();
  expect(provider.sessions[0]?.isStopped).toBe(true);
  expect(options.resume).toBe('session-1');
  expect(read().isInTerminal).toBe(true);
  expect(() => {
    dalang.say(projectId, 'Me too');
  }).toThrow('in_terminal');

  options.onAsked({ sessionId: 'session-1', text: 'From the terminal' });
  options.onEvent({ type: 'used_tool', tool: 'read_board', detail: '' });
  options.onEvent({ type: 'said', text: 'I heard you' });
  expect(texts()).toEqual(['Hello', 'Hi', 'From the terminal', '', 'I heard you']);

  close();
  await vi.waitFor(() => {
    expect(read().isInTerminal).toBe(false);
  });
  dalang.say(projectId, 'Back here');
  expect(provider.sessions.at(-1)?.options.resume).toBe('session-1');
});

it('starts a conversation that the chat can go on with', async () => {
  const { options } = await open();
  expect(options.resume).toBeUndefined();
  options.onAsked({ sessionId: 'new-one', text: 'First words' });
  await setup.dalang.closeTerminal(setup.projectId);
  setup.dalang.say(setup.projectId, 'Second words');
  expect(setup.provider.sessions.at(-1)?.options.resume).toBe('new-one');
});

it('tells what was said if the old session is gone', async () => {
  setup.dalang.say(setup.projectId, 'Remember the blue button');
  setup.provider.canResume = false;
  const { options } = await open();
  expect(options.resume).toBeUndefined();
  expect(options.instructions).toContain('Remember the blue button');
});

it('gives the same tools and limits as the chat', async () => {
  const { options } = await open();
  const use = (tool: string, input: Record<string, unknown>) => options.checkTool({ tool, input });
  expect(await use('Read', { file_path: 'readme.txt' })).toEqual({ allowed: true });
  expect(await use('Read', { file_path: '.env' })).toMatchObject({ allowed: false });
  expect(await use('Read', { file_path: '../other.txt' })).toMatchObject({ allowed: false });
  expect(await use('Bash', { command: 'dir' })).toMatchObject({ allowed: false });
  expect(options.appTools.map(({ name }) => name)).toEqual([
    'read_board',
    'add_task',
    'approve_issue',
    'start_task',
    'pause_task',
  ]);
});

it('tells about stopped agents with the next message, once', async () => {
  const { board, projectId, provider, addTask } = setup;
  const { options } = await open();
  const { taskId } = addTask('Fix it');
  const start = options.appTools.find(({ name }) => name === 'start_task');
  expect(await start?.run({ task_id: taskId })).toContain('Started');
  await vi.waitFor(() => {
    expect(provider.sessions).toHaveLength(1);
  });
  provider.sessions[0]?.emit({ type: 'said', text: 'Which colour?' });
  provider.sessions[0]?.emit({ type: 'turn_ended', costUsd: 0.1 });
  await vi.waitFor(() => {
    expect(board.get({ projectId, taskId }).status).toBe('needs_you');
  });
  const ask = () => options.onAsked({ sessionId: 'one', text: 'News?' });
  expect(ask().news).toContain('Which colour?');
  expect(ask().news).toBe('');
});

it('refuses messages once the daily limit is used up', async () => {
  const { rules, projectId, dalang, provider } = setup;
  dalang.say(projectId, 'Hello');
  provider.sessions[0]?.emit({ type: 'turn_ended', costUsd: 1 });
  const { options } = await open();
  rules.set(projectId, { ...defaultRules, dailyLimitUsd: 1 });
  const answer = options.onAsked({ sessionId: 'one', text: 'More' });
  expect(answer.refusal).toContain('daily limit');
  expect(texts()).toEqual(['Hello']);
  await dalang.stopAll();
  await expect(dalang.openTerminal(projectId)).rejects.toThrow('daily_limit');
});

it('opens nothing without a sign-in, and closes what opened too late', async () => {
  const { dalang, projectId, provider } = setup;
  provider.signedIn = false;
  await expect(dalang.openTerminal(projectId)).rejects.toThrow('signed_out');
  expect(read().isInTerminal).toBe(false);

  provider.signedIn = true;
  const opening = dalang.openTerminal(projectId);
  await dalang.closeTerminal(projectId);
  await opening;
  await provider.terminals[0]?.closed;
  expect(read().isInTerminal).toBe(false);
});

it('keeps what is on the screen for a page that opens later', async () => {
  const { dalang, projectId } = setup;
  const outputs: unknown[] = [];
  dalang.onOutput((output) => outputs.push(output));
  const opening = dalang.openTerminal(projectId);
  dalang.terminals.resize(projectId, { columns: 90, rows: 20 });
  await opening;
  const terminal = setup.provider.terminals[0];
  expect(terminal?.size).toEqual({ columns: 90, rows: 20 });
  terminal?.options.onOutput('Hello ');
  terminal?.options.onOutput('you');
  expect(outputs).toEqual([
    { projectId, text: 'Hello ', end: 6 },
    { projectId, text: 'you', end: 9 },
  ]);
  expect(dalang.terminals.read(projectId)).toEqual({ text: 'Hello you', end: 9 });
  dalang.terminals.type(projectId, 'Hi');
  expect(terminal?.typed).toEqual(['Hi']);

  terminal?.options.onOutput('x'.repeat(500_000));
  expect(dalang.terminals.read(projectId)).toMatchObject({ end: 500_009 });
  expect(dalang.terminals.read(projectId).text).toHaveLength(400_000);
  await dalang.closeTerminal(projectId);
  expect(dalang.terminals.read(projectId)).toEqual({ text: '', end: 0 });
});
