import { expect, it } from 'vitest';
import { createAgentSetup } from '../../../test/create-agent-setup';

async function finishTask(setup: ReturnType<typeof createAgentSetup>) {
  const ref = setup.addTask('Sign-in');
  await setup.supervisor.start(ref);
  const session = setup.provider.sessions.at(-1);
  const lines = { summary: 'Done.', did: 'Added it.', result: 'It works.' };
  await session?.useAppTool('finish_task', lines);
  session?.emit({ type: 'turn_ended', costUsd: 0 });
  await expect.poll(() => setup.board.get(ref).status).toBe('done');
  return ref;
}

it('adds finished work once the user asks, and remembers it', async () => {
  const setup = createAgentSetup();
  const ref = await finishTask(setup);
  expect(setup.additions.add).not.toHaveBeenCalled();
  expect(await setup.workAdditions.check(ref)).toMatchObject({ status: 'ready', commit: 'abc' });
  expect(await setup.workAdditions.add(ref, 'abc')).toEqual({ isCopyKept: false });
  const work = { taskId: ref.taskId, commit: 'abc', title: 'Sign-in' };
  expect(setup.additions.add).toHaveBeenCalledExactlyOnceWith(expect.any(String), work);
  const again = createAgentSetup(setup.database);
  expect(again.board.readFinished(ref.projectId)).toMatchObject([{ isAdded: true }]);
});

it('never adds work that is not finished or that is refused', async () => {
  const setup = createAgentSetup();
  const open = setup.addTask('Cart');
  expect(await setup.workAdditions.check(open)).toEqual({ status: 'none' });
  await expect(setup.workAdditions.add(open, 'abc')).rejects.toThrow('not_allowed');
  const wrong = { ...open, projectId: 'other' };
  await expect(setup.workAdditions.add(wrong, 'abc')).rejects.toThrow('not_found');
  const ref = await finishTask(setup);
  setup.additions.add.mockRejectedValueOnce(new Error('conflict'));
  await expect(setup.workAdditions.add(ref, 'abc')).rejects.toThrow('conflict');
  expect(setup.board.readFinished(ref.projectId)[0]?.isAdded).toBeUndefined();
  await setup.workAdditions.add(ref, 'abc');
});
