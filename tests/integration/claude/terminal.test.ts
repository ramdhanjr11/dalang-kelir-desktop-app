import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  createClaudeProvider,
  defineAppTool,
  type AgentEvent,
  type TerminalOptions,
} from '../../../src/main/modules/agents';
import { findPackage } from '../../../src/main/modules/agents/claude/find-engine';
import {
  openTerminalDoor,
  type TerminalDoor,
} from '../../../src/main/modules/agents/claude/terminal-door';
import {
  KEY_VARIABLE,
  listArguments,
  writeTerminalFiles,
} from '../../../src/main/modules/agents/claude/terminal-files';
import { createAgentEnvironment } from '../../../src/main/platform/agent-environment';
import { startPretendServer, type PretendServer, type Reply } from './pretend-server';

let root: string;
let folder: string;
let events: AgentEvent[];
let door: TerminalDoor;
let server: PretendServer | undefined;
const onAsked = vi.fn<TerminalOptions['onAsked']>();

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'dalang-kelir-door-'));
  folder = join(root, 'my project');
  mkdirSync(folder);
  writeFileSync(join(folder, 'inside.txt'), 'apple');
  writeFileSync(join(root, 'outside.txt'), 'hidden-plum');
  events = [];
  onAsked.mockReset().mockReturnValue({ news: 'Bima is done.' });
  door = await openTerminalDoor(options());
});

afterEach(() => {
  door.close();
  server?.close();
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

const options = (): TerminalOptions => ({
  folder,
  instructions: 'You are Dalang.',
  model: 'claude-haiku-5-5',
  builtInTools: ['Read'],
  appTools: [
    defineAppTool({
      name: 'read_board',
      description: 'Read the board.',
      input: {},
      run: () => Promise.resolve('Two cards.'),
    }),
  ],
  checkTool: ({ input }) =>
    Promise.resolve(
      String(input['file_path']).includes('outside')
        ? { allowed: false, message: 'Outside.' }
        : { allowed: true },
    ),
  onAsked,
  onEvent: (event) => events.push(event),
  onOutput: () => undefined,
});

const environment = (url: string) => ({
  ANTHROPIC_BASE_URL: url,
  ANTHROPIC_API_KEY: 'pretend',
  CLAUDE_CONFIG_DIR: join(root, 'config'),
  CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
  CLAUDE_CODE_MAX_RETRIES: '0',
});

/** The same as in a terminal, but Claude Code ends after one message. */
async function talk(replies: Reply[], key = door.key): Promise<string[]> {
  server = await startPretendServer(replies);
  const files = await writeTerminalFiles(options().instructions, door.url);
  const list = [...listArguments(options(), files.folder), '-p', 'Hello'];
  const variables = { ...environment(server.url), [KEY_VARIABLE]: key };
  const running = promisify(execFile)(findPackage(), list, {
    cwd: folder,
    env: { ...createAgentEnvironment(process.env), ...variables },
    timeout: 30_000,
  });
  running.child.stdin?.end();
  await running.catch(() => undefined);
  files.remove();
  return server.requests;
}

it('offers the tools of the app and reports what happens', { timeout: 50_000 }, async () => {
  const requests = await talk([
    { tool: 'mcp__dalang__read_board', input: {} },
    { tool: 'Read', input: { file_path: join(folder, 'inside.txt') } },
    { tool: 'Read', input: { file_path: join(root, 'outside.txt') } },
    { text: 'All done.' },
  ]);
  expect(requests[0]).toContain('You are Dalang.');
  expect(requests[0]).toContain('Bima is done.');
  const last = requests.at(-1) ?? '';
  expect(last).toContain('Two cards.');
  expect(last).toContain('apple');
  expect(last).toContain('Outside.');
  expect(last).not.toContain('hidden-plum');
  expect(onAsked).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ text: 'Hello' }));
  expect(events).toMatchObject([
    { type: 'used_tool', tool: 'read_board' },
    { type: 'used_tool', tool: 'Read' },
    { type: 'said', text: 'All done.' },
  ]);
});

it('sends nothing when the app refuses the message', { timeout: 50_000 }, async () => {
  onAsked.mockReturnValue({ refusal: 'Used up.' });
  expect(await talk([{ text: 'Never' }])).toEqual([]);
});

it('allows nothing when the app does not answer', { timeout: 50_000 }, async () => {
  expect(await talk([{ text: 'Never' }], 'wrong')).toEqual([]);
  expect(onAsked).not.toHaveBeenCalled();
});

it('goes on in the app with the cost of the terminal', { timeout: 60_000 }, async () => {
  await talk([{ text: 'In the terminal' }]);
  server?.close();
  const sessionId = onAsked.mock.lastCall?.[0].sessionId ?? '';
  const costs: number[] = [];
  const goOn = async (resume?: string) => {
    server = await startPretendServer([{ text: 'In the app' }]);
    const provider = createClaudeProvider({ environment: environment(server.url) });
    const session = provider.open({
      ...options(),
      ...(resume && { resume }),
      onEvent: (event) => event.type === 'turn_ended' && costs.push(event.costUsd),
    });
    session.send('Go on');
    await vi.waitFor(() => {
      expect(server?.requests).toHaveLength(1);
      expect(costs).toHaveLength(resume ? 1 : 2);
    }, 20_000);
    await session.stop();
    return server.requests[0];
  };
  expect(await goOn(sessionId)).toContain('In the terminal');
  await goOn();
  expect(costs[0]).toBeGreaterThan(costs[1] ?? Infinity);
});

it('lets nobody else in', async () => {
  const { host, port } = new URL(door.url);
  const ask = (headers: Record<string, string>, method = 'POST') =>
    new Promise<number | undefined>((resolve, reject) => {
      const sent = request(
        { host: '127.0.0.1', port, path: '/tools', method, headers },
        (answer) => {
          answer.resume();
          resolve(answer.statusCode);
        },
      );
      sent.on('error', reject).end('{"jsonrpc":"2.0","method":"notifications/initialized"}');
    });
  const authorization = `Bearer ${door.key}`;
  expect(await ask({ authorization })).toBe(202);
  expect(await ask({})).toBe(403);
  expect(await ask({ authorization: `${authorization}x` })).toBe(403);
  expect(await ask({ authorization, origin: `http://${host}` })).toBe(403);
  expect(await ask({ authorization, host: 'example.com' })).toBe(403);
  expect(await ask({ authorization }, 'GET')).toBe(405);
  door.close();
  await expect(ask({ authorization })).rejects.toThrow();
});
