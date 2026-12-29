import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AgentProvider, SessionOptions } from '../../src/main/modules/agents';
import { ServiceError, type CodeHost } from '../../src/main/modules/vault';
import type { ShowNotice } from '../../src/main/modules/notices';
import { startApp } from '../../src/main/start-app';
import { createPretendGoogle } from './pretend-google';

const table = [
  'One agent is **working**. See [the guide](https://example.com/guide).',
  '',
  '| Agent | Task | Status |',
  '|---|---|---|',
  '| Bima | Google sign-in | 3 of 5 steps |',
  '| Srikandi | Checkout page | Needs you |',
  '',
  '```sh',
  'npm test -- --run',
  '```',
].join('\n');

/** Writes word by word and never finishes. */
function writeForever({ onEvent }: SessionOptions): () => void {
  let count = 0;
  onEvent({ type: 'draft_started' });
  const timer = setInterval(() => {
    count += 1;
    onEvent({ type: 'drafted', text: `Word ${String(count)}. ` });
  }, 20);
  return () => {
    clearInterval(timer);
    onEvent({ type: 'context_used', percent: 48 });
    onEvent({ type: 'turn_ended', costUsd: 0.01 });
  };
}

/** Makes a card of every part of a message, and starts the todos. */
async function lead({ appTools, onEvent }: SessionOptions, message: string) {
  const useTool = (name: string, input: Record<string, unknown>) =>
    appTools.find((tool) => tool.name === name)?.run(input);

  if (message.startsWith('[App]')) {
    onEvent({ type: 'said', text: 'An agent is done.' });
  } else if (message === 'Signed out') {
    onEvent({ type: 'failed', reason: 'signed_out', detail: '' });
    return;
  } else if (message === 'Many') {
    for (let count = 1; count <= 250; count += 1) {
      onEvent({ type: 'said', text: `Line ${String(count)}` });
    }
  } else if (message === 'Table') {
    onEvent({ type: 'used_tool', tool: 'read_board', detail: '' });
    onEvent({ type: 'said', text: table });
  } else {
    for (const title of message.split(', ')) {
      const kind = title.includes('error') ? 'issue' : 'todo';
      const card = { title, description: '', kind, priority: 'medium' };
      const id = await useTool('add_task', card);
      if (kind === 'todo') await useTool('start_task', { task_id: id });
    }
    onEvent({ type: 'said', text: 'I made the cards.' });
  }
  onEvent({ type: 'turn_ended', costUsd: 0.01 });
}

/** Writes one point for each task that it hears about. */
async function writeReport({ appTools, onEvent }: SessionOptions, facts: string) {
  const { tasks } = JSON.parse(facts) as { tasks: { title: string }[] };
  const next = tasks.map(({ title }) => ({ title, text: 'Planned for tomorrow.' }));
  await appTools[0]?.run({ done: [], inProgress: [], next });
  onEvent({ type: 'turn_ended', costUsd: 0.01 });
}

async function work({ folder, appTools, onEvent }: SessionOptions, message: string) {
  const useTool = (name: string, input: Record<string, unknown>) =>
    appTools.find((tool) => tool.name === name)?.run(input);

  await useTool('plan_steps', { steps: ['Read the code', 'Change it', 'Test it'] });
  await useTool('report_progress', { done: 1, total: 3 });
  if (message.includes('Slow')) {
    writeFileSync(join(folder, 'large.txt'), 'A line of a large file\n'.repeat(4_000));
    writeFileSync(join(folder, 'readme.txt'), 'Hello again');
    onEvent({ type: 'used_tool', tool: 'Write', detail: 'readme.txt' });
    return;
  }
  if (message.includes('Choice')) {
    const options = [
      { label: 'Blue', detail: 'Looks like the logo.', isBest: true },
      { label: 'Green', detail: 'Easier to read.', isBest: false },
    ];
    await useTool('ask_user', { question: 'Which colour should the button have?', options });
  } else if (message.includes('Question')) {
    onEvent({ type: 'said', text: 'Which colour do you want?' });
  } else if (message.includes('Pull request')) {
    const input = { title: 'Add sign-in', body: 'Tested.', base: 'main', reason: 'To review it.' };
    const text = String(await useTool('open_pull_request', input));
    await useTool('finish_task', { summary: text, did: 'Opened it.', result: 'It can be read.' });
  } else if (message.includes('Command')) {
    const command = 'git branch made-by-command';
    const text = String(await useTool('run_command', { command, reason: 'To mark this point.' }));
    if (text.startsWith('Not allowed')) onEvent({ type: 'said', text: 'I may not do this.' });
    else
      await useTool('finish_task', {
        summary: text,
        did: 'Changed the page.',
        result: 'It works as asked.',
      });
  } else {
    writeFileSync(join(folder, 'result.txt'), message);
    await useTool('finish_task', {
      summary: 'Done as asked.',
      did: 'Changed the page.',
      result: 'It works as asked.',
    });
  }
  onEvent({ type: 'turn_ended', costUsd: 0.01 });
}

/** Follows the words in a task: Slow never ends, Question asks,
 * Choice asks with suggested answers,
 * Command runs a command, Pull request opens one, and anything else gets done. */
const pretendProvider: AgentProvider = {
  isSignedIn: () => Promise.resolve(true),
  openSignIn: () => Promise.resolve(),
  hasSession: () => Promise.resolve(true),
  /** A window without a window: it hears one message and answers it. */
  openTerminal: ({ onAsked, onEvent, resume = 'terminal' }) => {
    const { promise: closed, resolve: close } = Promise.withResolvers<undefined>();
    setTimeout(() => {
      onAsked({ sessionId: resume, text: 'Hello from the terminal' });
      onEvent({ type: 'said', text: 'Hello to the terminal' });
    }, 50);
    return Promise.resolve({
      closed,
      close: () => {
        close(undefined);
      },
    });
  },
  open: (options) => {
    let isStopped = false;
    const onEvent: SessionOptions['onEvent'] = (event) => {
      if (!isStopped) options.onEvent(event);
    };
    let stopWriting: () => void = () => undefined;
    onEvent({ type: 'started', sessionId: options.resume ?? options.folder });
    return {
      send: (message) => {
        const isDalang = options.appTools.some(({ name }) => name === 'add_task');
        if (isDalang && message === 'Long') {
          stopWriting = writeForever({ ...options, onEvent });
          return;
        }
        const isReport = options.appTools.some(({ name }) => name === 'write_report');
        const answer = isReport ? writeReport : isDalang ? lead : work;
        setTimeout(() => void answer({ ...options, onEvent }, message), 50);
      },
      interrupt: () => {
        stopWriting();
      },
      stop: () => {
        isStopped = true;
        return Promise.resolve(undefined);
      },
      close: () => {
        isStopped = true;
      },
    };
  },
};

/** Lets the main process believe that it is tomorrow, to test what happens when time passes. */
function moveClock(): void {
  const RealDate = Date;
  const now = () => RealDate.now() + 24 * 60 * 60_000;
  globalThis.Date = new Proxy(RealDate, {
    construct: (target, values: ConstructorParameters<typeof Date> | []) =>
      values.length === 0 ? new target(now()) : new target(...values),
    get: (target, name) => (name === 'now' ? now : (Reflect.get(target, name) as unknown)),
  });
}
if (process.argv.includes('--pretend-tomorrow')) moveClock();

/** Accepts one key and never uses the internet. */
const pretendHost: CodeHost = {
  readLogin: ({ key }) =>
    key === 'pretend-token'
      ? Promise.resolve('octo-example')
      : Promise.reject(new ServiceError(401, 'Bad credentials')),
  listIssues: () =>
    Promise.resolve([{ number: 7, title: 'Broken link', body: 'On the first page.' }]),
  readIssue: (_access, number) => Promise.resolve({ number, title: '', body: '' }),
  createIssue: ({ repository }) => Promise.resolve(`https://github.com/${repository}/issues/1`),
  commentIssue: ({ repository }) => Promise.resolve(`https://github.com/${repository}/issues/7`),
  closeIssue: () => Promise.resolve(),
  openPullRequest: ({ repository }) => Promise.resolve(`https://github.com/${repository}/pull/2`),
};

const services = {
  github: pretendHost,
  gitlab: pretendHost,
  ssh: {
    readHostKey: () => Promise.resolve(`ssh-ed25519 ${'A'.repeat(68)}`),
    run: () => Promise.resolve({ exitCode: 0, output: '' }),
  },
  other: { call: () => Promise.resolve({ isOk: true, status: 200, text: '{}' }) },
};

/** The last notification waits here for a test to click it. The real ones would pop up on screen. */
const showNotice: ShowNotice = ({ title, body }, onClick) => {
  Object.assign(globalThis, { pretendNotice: { text: `${title}: ${body}`, onClick } });
};
startApp(pretendProvider, { services, showNotice, ...createPretendGoogle() });
