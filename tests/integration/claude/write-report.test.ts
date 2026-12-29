import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { createClaudeProvider } from '../../../src/main/modules/agents';
import { Budget } from '../../../src/main/modules/rules';
import { createAgentSetup } from '../../../src/main/test/create-agent-setup';
import { ReportWriter } from '../../../src/main/modules/reports';
import { startPretendServer } from './pretend-server';

it(
  'writes a report through Claude Code, which gets no other tool',
  { timeout: 40_000 },
  async () => {
    const folder = mkdtempSync(join(tmpdir(), 'dalang-kelir-report-'));
    const point = { title: 'Cart', text: 'Repair the empty cart.' };
    const points = { done: [], inProgress: [], next: [point] };
    const server = await startPretendServer([{ tool: 'mcp__dalang__write_report', input: points }]);
    const provider = createClaudeProvider({
      environment: {
        ANTHROPIC_BASE_URL: server.url,
        ANTHROPIC_API_KEY: 'pretend',
        CLAUDE_CONFIG_DIR: join(folder, 'config'),
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
        CLAUDE_CODE_MAX_RETRIES: '0',
      },
    });
    const { bus, rules, spending, reports, projectId, addTask } = createAgentSetup();
    addTask('Cart');
    const { readFacts } = reports;
    const budget = new Budget(rules, spending);
    const writer = new ReportWriter({ bus, provider, rules, budget, readFacts });
    const day = new Date().toLocaleDateString('sv');
    expect(await writer.write({ projectId, day, language: 'id' })).toEqual({});
    expect(reports.read(day, 'id').groups[0]?.written).toEqual({ points, laterIds: [] });
    const request = server.requests.find((text) => text.includes('write_report')) ?? '';
    const { tools } = JSON.parse(request) as { tools: { name: string }[] };
    // Claude Code adds the placeholder itself. It does nothing.
    const names = tools
      .map(({ name }) => name)
      .filter((name) => name !== 'DeferredToolPlaceholder');
    expect(names).toEqual(['mcp__dalang__write_report']);
    server.close();
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  },
);
