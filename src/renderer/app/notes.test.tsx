import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ProjectSummary } from '../../shared/project';
import { installFakeDalang } from '../test/fake-dalang';
import { App } from './App';

type Dalang = ReturnType<typeof installFakeDalang>;
let dalang: Dalang;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  dalang = installFakeDalang();
});
afterEach(() => {
  vi.useRealTimers();
});

const wait = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

async function setWaiting(...titles: string[]) {
  const result = await dalang.listProjects();
  if (!result.ok || !result.value[0]) throw new Error('There is no project.');
  const activeTasks: ProjectSummary['activeTasks'] = titles.map((title) => ({
    id: title,
    title,
    agent: 'Bima',
    needsYou: true,
  }));
  const [first, ...others] = result.value;
  dalang.listProjects.mockResolvedValue({
    ok: true,
    value: [{ ...first, running: 1, activeTasks }, ...others],
  });
  act(() => {
    dalang.announceChange();
  });
  await wait(100);
}

async function stopAll() {
  fireEvent.click(await screen.findByRole('button', { name: 'Stop all agents' }));
  await wait(0);
}

it('tells about saved events that could not be read', async () => {
  dalang.countUnreadable.mockResolvedValue({ ok: true, value: 2 });
  render(<App />);
  expect(await screen.findByText(/2 saved entries could not be read/)).toBeTruthy();
  await wait(20_000);
  expect(screen.queryByText(/2 saved entries could not be read/)).toBeTruthy();
});

it('takes a good result away by itself, but not while the mouse is on it', async () => {
  await setWaitingBeforeStart();
  await stopAll();
  const note = screen.getByRole('button', { name: 'Close this note' }).closest('section');
  if (!note) throw new Error('There is no note.');
  fireEvent.mouseEnter(note);
  await wait(20_000);
  expect(note.isConnected).toBe(true);
  fireEvent.mouseLeave(note);
  await wait(6_100);
  expect(note.isConnected).toBe(false);
});

it('keeps a problem until it is closed, and tells it at once', async () => {
  dalang.stopAll.mockResolvedValue({ ok: false, reason: 'unknown_error' } as never);
  await setWaitingBeforeStart();
  await stopAll();
  await wait(60_000);
  expect(screen.queryByRole('alert')).not.toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Close this note' }));
  expect(screen.queryByRole('alert')).toBeNull();
});

it('shows at most three notes', async () => {
  await setWaitingBeforeStart();
  for (let count = 0; count < 5; count += 1) await stopAll();
  expect(screen.getAllByRole('button', { name: 'Close this note' })).toHaveLength(3);
});

it('says when an agent starts to wait, until it no longer does', async () => {
  await setWaitingBeforeStart();
  expect(screen.queryByText('Bima needs you: Old')).toBeNull();
  await setWaiting('Old', 'New');
  await wait(60_000);
  const note = screen.getByText('Bima needs you: New').closest('section');
  if (!note) throw new Error('There is no note.');
  expect(within(note).queryByRole('button', { name: 'Open task' })).not.toBeNull();
  await setWaiting('Old');
  expect(screen.queryByText('Bima needs you: New')).toBeNull();
});

it('takes the notes about waiting agents away in the Inbox', async () => {
  await setWaitingBeforeStart();
  await setWaiting('Old', 'New');
  fireEvent.click(screen.getByRole('button', { name: /^Inbox/ }));
  await wait(0);
  expect(screen.queryByText('Bima needs you: New')).toBeNull();
});

it('opens the task of a note', async () => {
  await setWaitingBeforeStart();
  await setWaiting('Old', 'New');
  fireEvent.click(screen.getByRole('button', { name: 'Open task' }));
  await wait(0);
  expect(screen.queryByText('Bima needs you: New')).toBeNull();
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Agent' }).checked).toBe(true);
});

async function setWaitingBeforeStart() {
  await setWaiting('Old');
  render(<App />);
  await screen.findByRole('log', { name: 'Chat' });
}
