import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createClaudeProvider, type AgentEvent } from '../../../src/main/modules/agents';
import { checkFileTool } from '../../../src/main/modules/agents/file-policy';
import { startPretendServer } from './pretend-server';

let root: string;
let folder: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'dalang-kelir-agent-'));
  folder = join(root, 'project');
  mkdirSync(join(folder, 'sub', '.aws'), { recursive: true });
  mkdirSync(join(root, 'private'));
  writeFileSync(join(root, 'private', 'outside-name.txt'), 'FINDME outside');
  writeFileSync(join(folder, 'open.txt'), 'FINDME open\n');
  const secrets = ['.env', '.env.local', 'key.pem', 'Server.KEY', 'sub/.ENV', 'sub/.aws/config'];
  for (const name of secrets) writeFileSync(join(folder, name), 'FINDME hidden\n');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** Runs the real Claude Code with these calls and returns what it sent back. */
async function call(calls: { tool: string; input: Record<string, unknown> }[]): Promise<string> {
  const server = await startPretendServer([...calls, { text: 'Done' }]);
  const events: AgentEvent[] = [];
  const session = createClaudeProvider({
    environment: {
      ANTHROPIC_BASE_URL: server.url,
      ANTHROPIC_API_KEY: 'pretend',
      CLAUDE_CONFIG_DIR: join(root, 'config'),
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
      CLAUDE_CODE_MAX_RETRIES: '0',
    },
  }).open({
    folder,
    instructions: 'You are Bima.',
    model: 'claude-haiku-5-5',
    builtInTools: ['Read', 'Glob', 'Grep'],
    appTools: [],
    checkTool: (request) => Promise.resolve(checkFileTool(folder, request)),
    onEvent: (event) => events.push(event),
  });
  try {
    session.send('Please begin');
    await vi.waitFor(() => {
      expect(events.some(({ type }) => type === 'turn_ended')).toBe(true);
    }, 40_000);
    return server.requests.at(-1) ?? '';
  } finally {
    await session.stop();
    server.close();
  }
}

it('never finds text in a secret file', { timeout: 50_000 }, async () => {
  const search = { pattern: 'FINDME', output_mode: 'content' };
  const globs = [undefined, '.env', '.e*', '**/*.{pem,KEY}', '**/.ENV', '**/.aws/**'];
  const answer = await call(
    globs.map((glob) => ({ tool: 'Grep', input: { ...search, ...(glob && { glob }) } })),
  );
  expect(answer).toContain('FINDME open');
  expect(answer).not.toContain('FINDME hidden');
});

it('never lists or reads files outside the folder', { timeout: 50_000 }, async () => {
  const outside = join(root, 'private').replaceAll('\\', '/');
  const answer = await call([
    { tool: 'Glob', input: { pattern: `${outside}/**` } },
    { tool: 'Glob', input: { pattern: '../private/**' } },
    { tool: 'Glob', input: { pattern: `{${outside},x}/**` } },
    { tool: 'Glob', input: { pattern: '*.txt' } },
  ]);
  expect(answer).toContain('open.txt');
  expect(answer).not.toContain('outside-name');
});
