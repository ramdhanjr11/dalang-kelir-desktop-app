import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Refusal } from '../../refusal';
import { createAgentSetup } from '../../test/create-agent-setup';
import { createMemoryFiles } from '../../test/create-pretend-google';

type Setup = ReturnType<typeof createAgentSetup>;
let desk: Setup;
let laptop: Setup;
let drive: ReturnType<typeof createMemoryFiles>;

/** What `start-app` does with a merge. */
function watch(setup: Setup) {
  setup.bus.onMerged(() => {
    setup.supervisor.abandonMoved();
    setup.dalang.abandonMoved();
  });
  return setup;
}

beforeEach(async () => {
  // Before the computers, because each of them keeps the clock that it starts with.
  vi.useFakeTimers({ toFake: ['Date'] });
  drive = createMemoryFiles();
  desk = watch(createAgentSetup(undefined, { files: drive.files }));
  laptop = watch(createAgentSetup(undefined, { files: drive.files, hasProject: false }));
  await desk.keys.create('a pretend password');
  await laptop.keys.create('a pretend password');
  await desk.sync.start('pretend-secret');
  await laptop.sync.join(await desk.sync.writeRecoveryKey());
  await desk.sync.check();
});
afterEach(() => {
  vi.useRealTimers();
});

const homeOf = (setup: Setup) => setup.projects.findHome(desk.projectId);

it('moves a project with its work, and only one computer runs it', async () => {
  const ref = desk.addTask('Cart crash');
  await desk.supervisor.start(ref);
  desk.dalang.say(desk.projectId, 'Hello');
  desk.branches.send.mockResolvedValueOnce([ref.taskId]);
  await desk.moves.release(desk.projectId);
  expect(desk.provider.sessions.every(({ isStopped }) => isStopped)).toBe(true);
  expect(desk.board.get(ref).status).toBe('todo');
  await expect(desk.supervisor.start(ref)).rejects.toThrow('other_computer');

  await laptop.sync.check();
  expect(homeOf(laptop)).toMatchObject({ isHere: false, isReleased: true, sent: [ref.taskId] });
  await laptop.moves.take(desk.projectId, 'D:/store');
  expect(laptop.branches.fetch).toHaveBeenCalledWith('D:/store', [ref.taskId]);
  expect(laptop.projects.get(desk.projectId).folder).toBe('D:/store');
  await laptop.supervisor.start(ref);
  const [session] = laptop.provider.sessions;
  expect(session?.options.resume).toBeUndefined();
  expect(session?.received[0]).toContain('An earlier agent already worked on this.');
  await desk.sync.check();
  expect(homeOf(desk).isHere).toBe(false);
  await expect(laptop.moves.take(desk.projectId, 'D:/store')).rejects.toThrow('not_allowed');
});

it('stays when the work cannot be pushed', async () => {
  const ref = desk.addTask('Cart crash');
  desk.branches.send.mockRejectedValueOnce(new Refusal('push_failed'));
  await expect(desk.moves.release(desk.projectId)).rejects.toThrow('push_failed');
  expect(homeOf(desk).isHere).toBe(true);
  await desk.supervisor.start(ref);
});

it('starts nothing while the work is being pushed', async () => {
  const ref = desk.addTask('Cart crash');
  desk.branches.send.mockImplementationOnce(async () => {
    await expect(desk.supervisor.start(ref)).rejects.toThrow('not_allowed');
    return [];
  });
  await desk.moves.release(desk.projectId);
  expect(desk.provider.sessions).toEqual([]);
});

it('takes a project from a lost computer, which stops when it comes back', async () => {
  const ref = desk.addTask('Cart crash');
  await desk.supervisor.start(ref);
  await desk.sync.check();
  vi.advanceTimersByTime(1_000);
  await laptop.moves.take(desk.projectId, 'D:/store');
  expect(laptop.board.get(ref).status).toBe('todo');
  vi.advanceTimersByTime(1_000);
  await laptop.supervisor.start(ref);
  await laptop.sync.check();
  await desk.sync.check();
  expect(desk.provider.sessions[0]?.isStopped).toBe(true);
  expect(desk.board.get(ref).status).toBe('running');
  await laptop.sync.check();
  expect(laptop.board.get(ref).status).toBe('running');
  expect(laptop.provider.sessions[0]?.isStopped).toBe(false);
});

it('reads the sync before it runs anything after a break', async () => {
  const ref = desk.addTask('Cart crash');
  vi.advanceTimersByTime(11 * 60_000);
  await expect(desk.supervisor.start(ref)).rejects.toThrow('sync_first');
  expect(() => {
    desk.dalang.say(desk.projectId, 'Hello');
  }).toThrow('sync_first');
  await laptop.moves.take(desk.projectId, 'D:/store');
  desk.google.getToken.mockRejectedValueOnce(new Refusal('google_offline'));
  await desk.sync.check();
  await expect(desk.supervisor.start(ref)).rejects.toThrow('sync_first');
  await desk.sync.check();
  await expect(desk.supervisor.start(ref)).rejects.toThrow('other_computer');
});

it('recovers after a crash only once it knows that the project is still here', async () => {
  const ref = desk.addTask('Cart crash');
  await desk.supervisor.start(ref);
  await desk.sync.check();
  const again = createAgentSetup(desk.database, {
    files: drive.files,
    keyFile: desk.keyFile,
  });
  await again.keys.readStatus();
  again.supervisor.recoverAll();
  expect(again.board.get(ref).status).toBe('running');
  again.sync.onFirst(() => {
    again.supervisor.recoverAll();
  });
  await again.keys.unlock('a pretend password');
  await again.sync.check();
  expect(again.board.get(ref).status).toBe('todo');
});

it('shows what is missing on the new computer', async () => {
  await desk.accounts.connect('Work', 'key-of-me');
  const [account] = desk.accounts.list();
  await desk.accounts.allow(
    { projectId: desk.projectId, accountId: account?.id ?? '' },
    'C:/store',
  );
  await desk.sync.check();
  await laptop.sync.check();
  expect(await laptop.moves.checkTake(desk.projectId)).toEqual({
    isSignedIn: true,
    missingKeys: ['Work'],
  });
});

it('needs no sync while no other computer was ever connected', async () => {
  const alone = createAgentSetup();
  vi.advanceTimersByTime(60 * 60_000);
  await alone.supervisor.start(alone.addTask('Cart crash'));
  await alone.moves.release(alone.projectId);
  await alone.moves.take(alone.projectId, 'C:/store');
  expect(alone.projects.findHome(alone.projectId).isHere).toBe(true);
});
