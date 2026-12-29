import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { NoticeSettings } from '../../../shared/notice';
import { createAgentSetup } from '../../test/create-agent-setup';
import { Notices, type Notice } from '.';

const show = vi.fn<(notice: Notice) => void>();
const showCount = vi.fn<(count: number, text: string) => void>();
const all: NoticeSettings = {
  language: 'en',
  kinds: { waiting: true, done: true, failed: true },
};
let setup: ReturnType<typeof createAgentSetup>;
let notices: Notices;
let isInFront: boolean;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  isInFront = false;
  setup = createAgentSetup();
  notices = new Notices({ ...setup, isInFront: () => isInFront, show, showCount });
  notices.set(all);
});
afterEach(() => {
  notices.close();
  vi.useRealTimers();
});

async function start(title: string) {
  const ref = setup.addTask(title);
  await setup.supervisor.start(ref);
  const session = setup.provider.sessions.at(-1);
  if (!session) throw new Error('No agent started.');
  return { ref, session };
}

async function ask(title: string, question = 'Which colour?') {
  const { ref, session } = await start(title);
  session.emit({ type: 'said', text: question });
  session.emit({ type: 'turn_ended', costUsd: 0 });
  return ref;
}
const waitForNotice = () => vi.advanceTimersByTimeAsync(1_500);

it('tells who waits and for which task, but not what the question says', async () => {
  const ref = await ask('Button', 'May I run rm -rf with key abc?');
  await waitForNotice();
  expect(show).toHaveBeenCalledExactlyOnceWith({
    title: 'Bima needs you',
    body: 'Button\nStore',
    target: ref,
  });
  expect(showCount).toHaveBeenLastCalledWith(1, '1 waiting for you');
});

it('makes one notice of what happens at once', async () => {
  await ask('Button');
  await ask('Header');
  await waitForNotice();
  expect(show).toHaveBeenCalledExactlyOnceWith({
    title: '2 things happened',
    body: 'Button\nHeader',
    target: null,
  });
});

it('stays silent while the window is in front, but still counts', async () => {
  isInFront = true;
  const ref = await ask('Button');
  await waitForNotice();
  expect(show).not.toHaveBeenCalled();
  expect(showCount).toHaveBeenLastCalledWith(1, '1 waiting for you');
  isInFront = false;
  await setup.supervisor.start(ref, 'Blue');
  await waitForNotice();
  expect(show).not.toHaveBeenCalled();
  expect(showCount).toHaveBeenLastCalledWith(0, '0 waiting for you');
});

it('tells about finished work in the language of the page', async () => {
  notices.set({ ...all, language: 'id' });
  const { ref } = await start('Button');
  setup.board.move(ref, 'done');
  await waitForNotice();
  expect(show).toHaveBeenCalledExactlyOnceWith({
    title: 'Bima sudah selesai',
    body: 'Button\nStore',
    target: ref,
  });
});

it('leaves out a kind that is switched off', async () => {
  notices.set({ ...all, kinds: { ...all.kinds, failed: false } });
  const { session } = await start('Button');
  session.emit({ type: 'failed', reason: 'signed_out', detail: '' });
  await waitForNotice();
  expect(show).not.toHaveBeenCalled();
  expect(showCount).toHaveBeenLastCalledWith(1, '1 waiting for you');
});
