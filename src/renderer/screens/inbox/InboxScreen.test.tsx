import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Inbox, InboxItem } from '../../../shared/inbox';
import { App } from '../../app/App';
import { createSummary, createTask, installFakeDalang } from '../../test/fake-dalang';

const store = { id: 'store', name: 'Online store' };
const since = '2026-01-05T08:00:00.000Z';
const question: InboxItem = {
  id: 'q1',
  kind: 'question',
  project: { id: 'blog', name: 'Blog' },
  since,
  task: createTask({
    id: 'button',
    title: 'Button',
    status: 'needs_you',
    agent: 'Bima',
    stop: { reason: 'asked', detail: 'Which colour?' },
    options: [{ label: 'Blue', detail: 'Like the logo.', isBest: true }],
  }),
};
const permission: InboxItem = {
  id: 'a1',
  kind: 'permission',
  project: store,
  since,
  task: createTask({
    id: 'tests',
    title: 'Tests',
    status: 'needs_you',
    agent: 'Arjuna',
    pendingAction: {
      id: 'a1',
      kind: 'command',
      target: 'C:/work',
      command: 'npm test',
      reason: 'To check.',
    },
  }),
};
const idea: InboxItem = {
  id: 'i1',
  kind: 'idea',
  project: store,
  since,
  task: createTask({ id: 'points', title: 'Points for buyers' }),
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const settle = () => act(() => vi.advanceTimersByTimeAsync(0));

async function openInbox(waiting: InboxItem[], answered: Inbox['answered'] = []) {
  const dalang = installFakeDalang();
  dalang.listProjects.mockResolvedValue({ ok: true, value: [createSummary({ needsYou: 2 })] });
  dalang.getInbox.mockResolvedValue({ ok: true, value: { waiting, answered } });
  render(<App />);
  await settle();
  fireEvent.click(screen.getByRole('button', { name: /^Inbox/ }));
  await settle();
  return dalang;
}
const press = (name: string | RegExp) => {
  fireEvent.click(screen.getByRole('button', { name }));
};
const list = () => within(screen.getByRole('region', { name: 'Waiting for you' }));

it('holds an answer back, and undoing it sends nothing', async () => {
  const dalang = await openInbox([question, idea]);
  press(/^Blue/);
  expect(screen.queryByText('Your answer for “Button” is sent in a few seconds.')).not.toBeNull();
  expect(list().queryByText('Button')).toBeNull();
  press('Undo');
  expect(screen.queryByRole('heading', { level: 2, name: 'Button' })).not.toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(20_000));
  expect(dalang.startTask).not.toHaveBeenCalled();
});

it('sends an answer by itself, also after leaving the Inbox', async () => {
  const dalang = await openInbox([question]);
  press(/^Blue/);
  press('Report');
  await act(() => vi.advanceTimersByTimeAsync(9_000));
  const answer = { projectId: 'blog', taskId: 'button', message: 'Blue' };
  expect(dalang.startTask).toHaveBeenCalledExactlyOnceWith(answer);
});

it('brings an answer back that did not arrive, with the words that were typed', async () => {
  const dalang = await openInbox([question]);
  dalang.startTask.mockResolvedValue({ ok: false, reason: 'limit_reached' });
  const field = () => screen.getByRole('textbox', { name: 'Or in your own words' });
  fireEvent.change(field(), { target: { value: 'Dark red' } });
  press('Send answer');
  await act(() => vi.advanceTimersByTimeAsync(9_000));
  expect(screen.queryByText(/All places for agents are taken/)).not.toBeNull();
  expect(field()).toHaveProperty('value', 'Dark red');
});

it('sends the first answer as soon as there is a second one', async () => {
  const dalang = await openInbox([question, idea]);
  press(/^Blue/);
  press('Move to Todo');
  await settle();
  expect(dalang.startTask).toHaveBeenCalledOnce();
  expect(dalang.approveIssue).not.toHaveBeenCalled();
});

it('never sends a held answer after everything was stopped', async () => {
  const dalang = await openInbox([question]);
  press(/^Blue/);
  press('Stop all agents');
  await act(() => vi.advanceTimersByTimeAsync(20_000));
  expect(dalang.stopAll).toHaveBeenCalledOnce();
  expect(dalang.startTask).not.toHaveBeenCalled();
});

it('approves exactly the action on screen, at once and without undo', async () => {
  const dalang = await openInbox([permission, idea]);
  expect(screen.queryByText('npm test')).not.toBeNull();
  press('Approve command');
  await settle();
  const action = { projectId: 'store', taskId: 'tests', actionId: 'a1', isApproved: true };
  expect(dalang.decideAction).toHaveBeenCalledExactlyOnceWith(action);
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

it('stays with the item on screen when something new comes first', async () => {
  const dalang = await openInbox([idea]);
  const value = { waiting: [permission, idea], answered: [] };
  dalang.getInbox.mockResolvedValue({ ok: true, value });
  act(() => {
    dalang.announceChange();
  });
  await settle();
  expect(list().queryByText(/Tests/)).not.toBeNull();
  expect(screen.queryByRole('heading', { level: 2, name: 'Points for buyers' })).not.toBeNull();
});

it('filters by kind and shows what was answered today', async () => {
  const answer = { id: 'e1', title: 'Old question', projectName: 'Blog', at: since };
  await openInbox([permission, question, idea], [{ ...answer, answer: 'told', text: 'Yes' }]);
  fireEvent.click(screen.getByRole('radio', { name: 'Ideas' }));
  expect(list().getAllByRole('button')).toHaveLength(1);
  const answered = within(screen.getByRole('region', { name: 'Answered today' }));
  expect(answered.queryByText('Answered: Yes')).not.toBeNull();
});
