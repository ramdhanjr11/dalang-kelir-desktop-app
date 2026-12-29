import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from '../../app/App';
import { createBoard, createTask, installFakeDalang } from '../../test/fake-dalang';

const board = createBoard([
  createTask({ id: '1', title: 'Blurry images', priority: 'high' }),
  createTask({
    id: '2',
    title: 'Cart crash',
    source: { kind: 'gitlab', number: 42, repository: 'store-app' },
  }),
  createTask({ id: '3', title: 'End-to-end tests', status: 'todo', waitsFor: '4' }),
  createTask({
    id: '4',
    title: 'Google sign-in',
    status: 'running',
    agent: 'Bima',
    steps: { done: 3, total: 5 },
  }),
]);

const inColumn = (name: string) => within(screen.getByRole('region', { name }));

async function renderApp() {
  render(<App />);
  await screen.findByRole('heading', { level: 1 });
}

it('places each task in the column of its status', async () => {
  installFakeDalang(board);
  await renderApp();
  expect(inColumn('Issues').getAllByRole('listitem')).toHaveLength(2);
  expect(inColumn('Todo').queryByText('Waiting for Google sign-in')).not.toBeNull();
  expect(inColumn('In progress').queryByText('3 of 5 steps')).not.toBeNull();
  expect(screen.queryByText('7 done, 4 to go, nothing waiting for you')).not.toBeNull();
});

it('shows only issues from the chosen source', async () => {
  installFakeDalang(board);
  await renderApp();
  await userEvent.click(screen.getByRole('radio', { name: 'GitLab' }));
  const cards = inColumn('Issues').getAllByRole('listitem');
  expect(cards.map((card) => within(card).getByRole('button').textContent)).toEqual(['Cart crash']);
});

it('explains the next step in every empty column', async () => {
  installFakeDalang();
  await renderApp();
  expect(inColumn('Issues').queryByText(/^No issues yet/)).not.toBeNull();
  expect(inColumn('Todo').queryByText(/^Nothing to do yet/)).not.toBeNull();
  expect(inColumn('In progress').queryByText(/^No agents are running/)).not.toBeNull();
});

it('approves an issue from its details', async () => {
  const dalang = installFakeDalang(board);
  await renderApp();
  await userEvent.click(screen.getByRole('button', { name: 'Cart crash' }));
  expect(screen.queryByText('GitLab #42 in store-app')).not.toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Move to Todo' }));
  expect(dalang.approveIssue).toHaveBeenCalledExactlyOnceWith({ projectId: 'store', taskId: '2' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByText('Cart crash moved to Todo.')).not.toBeNull();
});

it('keeps the details open and says why something was refused', async () => {
  const dalang = installFakeDalang(board);
  dalang.approveIssue.mockResolvedValue({ ok: false, reason: 'not_allowed' });
  await renderApp();
  await userEvent.click(screen.getByRole('button', { name: 'Cart crash' }));
  await userEvent.click(screen.getByRole('button', { name: 'Move to Todo' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Cart crash' }));
  expect(dialog.queryByText(/^This task cannot move there now/)).not.toBeNull();
});

it('adds a task, and asks for a title first', async () => {
  const dalang = installFakeDalang(board);
  await renderApp();
  await userEvent.click(screen.getByRole('button', { name: 'Add a task' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Add a task' }));
  await userEvent.click(dialog.getByRole('button', { name: 'Add a task' }));
  expect(dialog.queryByText('Give the task a title first.')).not.toBeNull();
  await userEvent.type(dialog.getByRole('textbox', { name: 'Title' }), 'Price filter{Enter}');
  expect(dalang.addTask).toHaveBeenCalledExactlyOnceWith({
    projectId: 'store',
    title: 'Price filter',
    description: '',
    status: 'todo',
    priority: 'medium',
  });
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('shows new data after a change', async () => {
  const dalang = installFakeDalang(board);
  await renderApp();
  const tasks = [createTask({ id: '9', title: 'Price filter' })];
  dalang.getBoard.mockResolvedValue({ ok: true, value: createBoard(tasks) });
  await act(async () => {
    dalang.announceChange();
    await Promise.resolve();
  });
  expect(await screen.findByRole('button', { name: 'Price filter' })).not.toBeNull();
});

it('says that it is loading', () => {
  installFakeDalang().listProjects.mockReturnValue(new Promise(() => undefined));
  render(<App />);
  expect(screen.getByRole('status').textContent).toBe('Loading…');
});

it('offers to try again after a failure', async () => {
  const dalang = installFakeDalang(board);
  dalang.getBoard.mockResolvedValueOnce({ ok: false, reason: 'failed' });
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('region', { name: 'Issues' })).not.toBeNull();
});

const waiting = createTask({
  id: '5',
  title: 'Checkout page',
  status: 'needs_you',
  agent: 'Arjuna',
  stop: { reason: 'asked', detail: 'Which payment methods?' },
});

it('starts a task, but not one that waits for another', async () => {
  const todo = createTask({ id: '6', title: 'Price filter', status: 'todo' });
  const dalang = installFakeDalang(createBoard([...board.tasks, todo]));
  await renderApp();
  await userEvent.click(screen.getByRole('button', { name: 'End-to-end tests' }));
  expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  await userEvent.click(screen.getByRole('button', { name: 'Price filter' }));
  await userEvent.click(screen.getByRole('button', { name: 'Start' }));
  expect(dalang.startTask).toHaveBeenCalledExactlyOnceWith({ projectId: 'store', taskId: '6' });
});

it('explains why an agent cannot start', async () => {
  const todo = createTask({ id: '6', title: 'Price filter', status: 'todo' });
  const dalang = installFakeDalang(createBoard([todo]));
  dalang.startTask.mockResolvedValue({ ok: false, reason: 'no_repository' });
  await renderApp();
  await userEvent.click(screen.getByRole('button', { name: 'Price filter' }));
  await userEvent.click(screen.getByRole('button', { name: 'Start' }));
  expect(screen.queryByText(/^Agents need a Git repository/)).not.toBeNull();
});

it('shows the question of an agent and sends the answer', async () => {
  const dalang = installFakeDalang(createBoard([waiting]));
  await renderApp();
  expect(inColumn('In progress').queryByText('Waiting for your answer')).not.toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Checkout page' }));
  expect(screen.queryByText('Which payment methods?')).not.toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Send answer' }));
  expect(screen.queryByText('Write an answer first.')).not.toBeNull();
  await userEvent.type(screen.getByRole('textbox', { name: 'Your answer' }), 'Cards{Enter}');
  expect(dalang.startTask).toHaveBeenCalledExactlyOnceWith({
    projectId: 'store',
    taskId: '5',
    message: 'Cards',
  });
});

it('pauses one agent or all of them', async () => {
  const dalang = installFakeDalang(board);
  await renderApp();
  await userEvent.click(screen.getByRole('button', { name: 'Google sign-in' }));
  await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
  expect(dalang.pauseTask).toHaveBeenCalledExactlyOnceWith({ projectId: 'store', taskId: '4' });
  await userEvent.click(screen.getByRole('button', { name: 'Stop all agents' }));
  expect(dalang.stopAll).toHaveBeenCalledOnce();
});

it('gets issues from GitHub and says how many are new', async () => {
  const dalang = installFakeDalang(board);
  await renderApp();
  const get = screen.getByRole('button', { name: 'Get issues from GitHub' });
  dalang.importIssues.mockResolvedValueOnce({ ok: false, reason: 'no_issue_account' });
  await userEvent.click(get);
  await screen.findByText(/^No account in this project may read issues/);
  await userEvent.click(get);
  await screen.findByText('2 new issues on the Board.');
  expect(screen.queryByText(/^No account in this project/)).toBeNull();
});
