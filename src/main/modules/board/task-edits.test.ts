import { beforeEach, expect, it } from 'vitest';
import { createAgentSetup } from '../../test/create-agent-setup';

let setup: ReturnType<typeof createAgentSetup>;
beforeEach(() => {
  setup = createAgentSetup();
});

const titles = () => setup.board.read(setup.projectId).tasks.map(({ title }) => title);
const words = { title: 'Cart crash', description: 'Only with an empty cart' };

it('changes the words of a task, also after the app starts again', () => {
  const ref = setup.addTask('Cart');
  setup.board.edit(ref, words);
  expect(createAgentSetup(setup.database).board.get(ref)).toMatchObject(words);
});

it('removes a task and brings it back at its place', () => {
  setup.addTask('One');
  const ref = setup.addTask('Two');
  setup.addTask('Three');
  setup.board.setRemoved(ref, true);
  expect(titles()).toEqual(['One', 'Three']);
  expect(setup.board.get(ref).title).toBe('Two');
  setup.board.setRemoved(ref, false);
  expect(titles()).toEqual(['One', 'Two', 'Three']);
});

it('refuses both while an agent works on it', async () => {
  const ref = setup.addTask('Cart');
  await setup.supervisor.start(ref);
  expect(() => {
    setup.board.edit(ref, words);
  }).toThrow('not_allowed');
  expect(() => {
    setup.board.setRemoved(ref, true);
  }).toThrow('not_allowed');
});

it('neither starts nor changes a removed task', async () => {
  const ref = setup.addTask('Cart');
  setup.board.setRemoved(ref, true);
  await expect(setup.supervisor.start(ref)).rejects.toThrow('not_found');
  expect(setup.provider.sessions).toHaveLength(0);
  expect(() => {
    setup.board.edit(ref, words);
  }).toThrow('not_found');
});

it('lets go of a task that waited for a removed one', async () => {
  const first = setup.addTask('Sign-in');
  const second = setup.addTask('Tests', { waitsFor: first.taskId });
  await expect(setup.supervisor.start(second)).rejects.toThrow('waits_for_other');
  setup.board.setRemoved(first, true);
  await setup.supervisor.start(second);
  expect(setup.board.get(second).status).toBe('running');
});

it('tells an agent that goes on what the task says now', async () => {
  const ref = setup.addTask('Cart');
  await setup.supervisor.start(ref);
  await setup.supervisor.pause(ref);
  setup.board.edit(ref, words);
  await setup.supervisor.start(ref);
  const [heard] = setup.provider.sessions.at(-1)?.received ?? [];
  expect(heard).toContain('The user changed this task');
  expect(heard).toContain(words.description);
  await setup.supervisor.pause(ref);
  await setup.supervisor.start(ref);
  expect(setup.provider.sessions.at(-1)?.received[0]).not.toContain('The user changed this task');
});
