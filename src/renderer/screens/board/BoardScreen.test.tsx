import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { BoardScreen, type BoardState } from './BoardScreen';
import { createSampleBoard } from './sample-board';

const inColumn = (name: string) => within(screen.getByRole('region', { name }));

function renderState(state: BoardState) {
  const onRetry = vi.fn();
  render(<BoardScreen state={state} onDecide={vi.fn()} onRetry={onRetry} />);
  return onRetry;
}

it('places each task in the column of its status', () => {
  render(<App />);
  expect(inColumn('Issues').getAllByRole('listitem')).toHaveLength(3);
  expect(inColumn('Todo').queryByText('Waiting for Google sign-in')).not.toBeNull();
  expect(inColumn('In progress').queryByText('3 of 5 steps')).not.toBeNull();
  expect(screen.queryByText('7 done, 7 to go, 1 waiting for you')).not.toBeNull();
});

it('shows only issues from the chosen source', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('radio', { name: 'GitLab' }));
  const cards = inColumn('Issues').getAllByRole('listitem');
  expect(cards.map((card) => within(card).getByRole('button').textContent)).toEqual([
    'App crashes when the cart is empty',
  ]);
});

it('finishes the task after approval', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Approve push' }));
  expect(screen.queryByRole('region', { name: 'Needs your decision' })).toBeNull();
  expect(screen.queryByText('8 done, 6 to go, nothing waiting for you')).not.toBeNull();
  expect(screen.queryByText('Checkout page approved and done.')).not.toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
});

it('returns the task to its agent when changes are asked for', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Ask for changes' }));
  expect(inColumn('In progress').queryByText('Checkout page')).not.toBeNull();
  expect(screen.queryByText('Srikandi is reworking Checkout page.')).not.toBeNull();
});

it('opens and closes the task details', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Order email sent twice' }));
  const dialog = screen.getByRole('dialog', { name: 'Order email sent twice' });
  expect(within(dialog).queryByText('GitHub #128 in online-store')).not.toBeNull();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('explains the next step in every empty column', () => {
  renderState({ status: 'ready', board: { ...createSampleBoard('en'), tasks: [] } });
  expect(inColumn('Issues').queryByText(/^No issues yet/)).not.toBeNull();
  expect(inColumn('Todo').queryByText(/^Nothing to do yet/)).not.toBeNull();
  expect(inColumn('In progress').queryByText(/^No agents are running/)).not.toBeNull();
});

it('says that it is loading', () => {
  renderState({ status: 'loading' });
  expect(screen.getByRole('status').textContent).toBe('Loading the Board…');
});

it('offers to try again after a failure', async () => {
  const onRetry = renderState({ status: 'error' });
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalledOnce();
});
