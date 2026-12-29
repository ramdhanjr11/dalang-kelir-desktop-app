import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  createClaudeProvider,
  type AgentEvent,
  type AgentSession,
  type SessionOptions,
} from '../../../src/main/modules/agents';
import { startPretendServer, type PretendServer, type Reply } from './pretend-server';

let folder: string;
let server: PretendServer;
let session: AgentSession | undefined;
let events: AgentEvent[];

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'dalang-kelir-agent-'));
  events = [];
});

afterEach(async () => {
  await session?.stop();
  session = undefined;
  server.close();
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

async function open(replies: Reply[], change: Partial<SessionOptions> = {}): Promise<AgentSession> {
  server = await startPretendServer(replies);
  const provider = createClaudeProvider({
    environment: {
      ANTHROPIC_BASE_URL: server.url,
      ANTHROPIC_API_KEY: 'pretend',
      CLAUDE_CONFIG_DIR: join(folder, 'config'),
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
      CLAUDE_CODE_MAX_RETRIES: '0',
    },
  });
  session = provider.open({
    folder,
    instructions: 'You are Bima.',
    model: 'claude-haiku-5-5',
    builtInTools: ['Read', 'Write', 'Bash'],
    appTools: [],
    checkTool: () => Promise.resolve({ allowed: true }),
    onEvent: (event) => events.push(event),
    ...change,
  });
  session.send('Please begin');
  return session;
}

const waitForEnd = () =>
  vi.waitFor(() => {
    expect(events.some(({ type }) => type === 'turn_ended' || type === 'failed')).toBe(true);
  }, 20_000);

async function run(replies: Reply[], change: Partial<SessionOptions> = {}): Promise<void> {
  await open(replies, change);
  await waitForEnd();
}

it('reports the session, the answer and the cost', { timeout: 30_000 }, async () => {
  await run([{ text: 'Hello from Bima' }]);
  expect(events.map(({ type }) => type)).toEqual(['started', 'said', 'turn_ended']);
  expect(events[1]).toEqual({ type: 'said', text: 'Hello from Bima' });
  expect(server.requests[0]).toContain('You are Bima.');
});

it('reports a draft and the context in a chat', { timeout: 30_000 }, async () => {
  await run([{ text: 'Hello from Bima' }], { isChat: true });
  expect(events.map(({ type }) => type)).toEqual([
    'started',
    'draft_started',
    'drafted',
    'said',
    'context_used',
    'turn_ended',
  ]);
  expect(events[2]).toEqual({ type: 'drafted', text: 'Hello from Bima' });
  const context = events.find((event) => event.type === 'context_used');
  expect(context?.percent).toBeGreaterThanOrEqual(0);
  expect(context?.percent).toBeLessThan(100);
});

it('stops one answer and goes on in the same session', { timeout: 50_000 }, async () => {
  const opened = await open([{ text: 'Once upon', isEndless: true }, { text: 'Back again' }], {
    isChat: true,
  });
  await vi.waitFor(() => {
    expect(events).toContainEqual({ type: 'drafted', text: 'Once upon' });
  }, 20_000);
  opened.interrupt();
  await vi.waitFor(() => {
    expect(events.at(-1)?.type).toBe('turn_ended');
  }, 5_000);
  events = [];
  opened.send('Go on');
  await waitForEnd();
  expect(events).toContainEqual({ type: 'said', text: 'Back again' });
});

it('asks before every tool, also a harmless one, and obeys a no', { timeout: 30_000 }, async () => {
  const path = join(folder, 'new.txt');
  const checkTool = vi.fn<SessionOptions['checkTool']>(({ tool }) =>
    Promise.resolve(tool === 'Write' ? { allowed: false, message: 'Not now' } : { allowed: true }),
  );
  await run(
    [
      { tool: 'Bash', input: { command: 'echo hello' } },
      { tool: 'Write', input: { file_path: path, content: 'x' } },
    ],
    { checkTool },
  );
  expect(checkTool.mock.calls.map(([request]) => request.tool)).toEqual(['Bash', 'Write']);
  expect(existsSync(path)).toBe(false);
  expect(server.requests.at(-1)).toContain('Not now');
});

it('runs a tool of the app with checked content', { timeout: 30_000 }, async () => {
  const runTool = vi.fn(() => Promise.resolve('Card added'));
  const addCard = {
    name: 'add_card',
    description: 'Adds a card',
    input: { title: z.string() },
    run: runTool,
  };
  await run([{ tool: 'mcp__dalang__add_card', input: { title: 'Price filter' } }], {
    appTools: [addCard],
  });
  expect(runTool).toHaveBeenCalledExactlyOnceWith({ title: 'Price filter' });
  expect(server.requests.at(-1)).toContain('Card added');
  expect(events).toContainEqual({ type: 'used_tool', tool: 'add_card', detail: 'Price filter' });
});

it('says when nobody is signed in', { timeout: 30_000 }, async () => {
  await run([{ status: 401 }]);
  expect(events).toContainEqual(expect.objectContaining({ type: 'failed', reason: 'signed_out' }));
});

it('continues a stopped session with everything that was said', { timeout: 50_000 }, async () => {
  await run([{ text: 'Hello from Bima' }]);
  const started = events.find((event) => event.type === 'started');
  if (!started) throw new Error('The session did not start.');
  await session?.stop();
  server.close();

  events = [];
  await run([{ text: 'Welcome back' }], { resume: started.sessionId });
  expect(events).toContainEqual({ type: 'said', text: 'Welcome back' });
  expect(server.requests[0]).toContain('Hello from Bima');
});

it('says what a turn has cost that was cut off, and goes on from there', async () => {
  const opened = await open([{ text: 'Once upon', isEndless: true }], { isChat: true });
  await vi.waitFor(() => {
    expect(events).toContainEqual({ type: 'drafted', text: 'Once upon' });
  }, 20_000);
  const started = events.find((event) => event.type === 'started');
  const count = events.length;
  const costUsd = await opened.stop();
  expect(costUsd).toBeGreaterThan(0);
  expect(events).toHaveLength(count);
  server.close();

  events = [];
  await run([{ text: 'Welcome back' }], { resume: started?.sessionId ?? '' });
  const ended = events.find((event) => event.type === 'turn_ended');
  expect(ended?.costUsd).toBeGreaterThan(costUsd ?? 0);
}, 50_000);

it('reports nothing after it was stopped', { timeout: 30_000 }, async () => {
  await run([{ text: 'Hello from Bima' }]);
  const count = events.length;
  session?.send('One more thing');
  await session?.stop();
  expect(events).toHaveLength(count);
});

it('fails before it starts when the earlier session is gone', { timeout: 30_000 }, async () => {
  await run([], { resume: '7f0a4c1e-52a3-4d8e-9b39-0c7f6d1f2a55' });
  expect(events[0]).toMatchObject({ type: 'failed', reason: 'stopped_unexpectedly' });
});

it('sends pictures and text files with a message', { timeout: 30_000 }, async () => {
  const data =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const agent = await open([{ text: 'Hello' }, { text: 'I see it' }]);
  await waitForEnd();
  agent.send('Look', [
    { kind: 'image', name: 'dot.png', type: 'image/png', data },
    { kind: 'text', name: 'log.txt', text: 'Line 7 failed' },
  ]);
  await vi.waitFor(() => {
    expect(events).toContainEqual({ type: 'said', text: 'I see it' });
  }, 20_000);
  expect(server.requests[1]).toContain('"media_type":"image/png"');
  expect(server.requests[1]).toContain('Line 7 failed');
});
