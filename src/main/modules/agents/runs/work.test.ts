import { beforeEach, expect, it } from 'vitest';
import { createAgentSetup } from '../../../test/create-agent-setup';
import type { FakeSession } from '../../../test/fake-agent-provider';

let setup: ReturnType<typeof createAgentSetup>;

beforeEach(() => {
  setup = createAgentSetup();
});

async function startTask() {
  const ref = setup.addTask('Sign-in');
  await setup.supervisor.start(ref);
  return { ref, session: newestSession() };
}

function newestSession(): FakeSession {
  const session = setup.provider.sessions.at(-1);
  if (!session) throw new Error('No session was opened.');
  return session;
}

it('shows the plan, the model, the branch and what the agent did', async () => {
  const { ref, session } = await startTask();
  await session.useAppTool('plan_steps', { steps: ['Read the code', 'Add the button'] });
  session.emit({ type: 'used_tool', tool: 'Read', detail: 'src/auth.ts' });
  session.emit({ type: 'said', text: 'I found it.' });
  const work = setup.work.read(ref);
  expect(work).toMatchObject({
    projectName: 'Store',
    branch: `dalang/${ref.taskId}`,
    model: 'claude-opus-5-6',
    plan: ['Read the code', 'Add the button'],
    task: { title: 'Sign-in', agent: 'Bima' },
  });
  expect(work.log.map(({ type }) => type)).toEqual([
    'agent.assigned',
    'agent.used_tool',
    'agent.said',
  ]);
});

it('adds up the cost of every session, also after a restart', async () => {
  const { ref, session } = await startTask();
  expect(setup.work.read(ref).costUsd).toBeUndefined();
  session.emit({ type: 'said', text: 'Which colour?' });
  session.emit({ type: 'turn_ended', costUsd: 0.25 });
  await expect.poll(() => setup.board.get(ref).status).toBe('needs_you');
  setup = createAgentSetup(setup.database);
  await setup.supervisor.start(ref, 'Blue');
  // The session that goes on starts with its earlier total.
  newestSession().emit({ type: 'turn_ended', costUsd: 0.75 });
  expect(setup.work.read(ref).costUsd).toBe(0.75);
  await expect.poll(() => setup.board.get(ref).status).toBe('needs_you');
  await setup.supervisor.handOver(ref, 'claude-sonnet-5-6');
  newestSession().emit({ type: 'turn_ended', costUsd: 0.25 });
  expect(setup.work.read(ref).costUsd).toBe(1);
});

it('keeps only the newest part of a long log', async () => {
  const { ref, session } = await startTask();
  for (let index = 1; index <= 600; index += 1) {
    session.emit({ type: 'said', text: String(index) });
  }
  const { log, isLogCut } = setup.work.read(ref);
  expect(log).toHaveLength(500);
  expect(log.at(-1)?.payload).toMatchObject({ text: '600' });
  expect(isLogCut).toBe(true);
});

it('knows nothing about a task of another project', async () => {
  const { ref } = await startTask();
  const wrong = { ...ref, projectId: 'other' };
  expect(() => setup.work.read(wrong)).toThrow('not_found');
  await expect(setup.work.listChanges(wrong)).rejects.toThrow('not_found');
});
