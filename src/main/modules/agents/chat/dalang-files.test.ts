import { beforeEach, expect, it } from 'vitest';
import { createAgentSetup } from '../../../test/create-agent-setup';

let setup: ReturnType<typeof createAgentSetup>;
beforeEach(() => {
  setup = createAgentSetup();
});

const file = { kind: 'text' as const, name: 'log.txt', text: 'Line 7 failed' };
const sessionAt = (index: number) => {
  const session = setup.provider.sessions.at(index);
  if (!session) throw new Error('No session was opened.');
  return session;
};

it('gives files to Claude but keeps only their names', () => {
  setup.dalang.say(setup.projectId, 'Look at this', [file]);
  expect(sessionAt(0).files).toEqual([file]);
  expect(setup.dalang.read(setup.projectId).messages).toMatchObject([
    { text: 'Look at this', files: ['log.txt'] },
  ]);
});

it('sends files with the message they belong to, and names them to a new session', async () => {
  setup.dalang.say(setup.projectId, 'First');
  setup.dalang.say(setup.projectId, 'Second', [file]);
  expect(sessionAt(0).files).toEqual([]);
  sessionAt(0).emit({ type: 'turn_ended', costUsd: 0.1 });
  expect(sessionAt(0).files).toEqual([file]);
  await setup.dalang.handOver(setup.projectId);
  setup.dalang.say(setup.projectId, 'Third');
  expect(sessionAt(1).received[0]).toContain('User: Second\n(Attached then: log.txt)');
});
