import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from '../../app/App';
import { createBoard, createTask, installFakeDalang } from '../../test/fake-dalang';

const board = createBoard([
  createTask({ id: '1', title: 'Blurry images', description: 'On phones' }),
  createTask({ id: '4', title: 'Google sign-in', status: 'running', agent: 'Bima' }),
]);

async function openTask(title: string) {
  const dalang = installFakeDalang(board);
  render(<App />);
  await screen.findByRole('heading', { level: 1 });
  await userEvent.click(screen.getByRole('button', { name: title }));
  return dalang;
}
const press = (name: string) =>
  userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }));

it('changes the title and keeps the description', async () => {
  const dalang = await openTask('Blurry images');
  await press('Edit');
  const title = screen.getByRole('textbox', { name: 'Title' });
  await userEvent.clear(title);
  await press('Save');
  expect(screen.queryByText('Give the task a title first.')).not.toBeNull();
  await userEvent.type(title, 'Sharp images');
  await press('Save');
  const words = { title: 'Sharp images', description: 'On phones' };
  expect(dalang.editTask).toHaveBeenCalledWith({ projectId: 'store', taskId: '1', ...words });
  expect(screen.queryByText('Sharp images saved.')).not.toBeNull();
});

it('removes a task and can undo it', async () => {
  const dalang = await openTask('Blurry images');
  await press('Remove');
  expect(dalang.removeTask).toHaveBeenCalledWith({ projectId: 'store', taskId: '1' });
  expect(screen.queryByRole('dialog')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(dalang.restoreTask).toHaveBeenCalledWith({ projectId: 'store', taskId: '1' });
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

it('offers neither while an agent works on it', async () => {
  installFakeDalang(board);
  render(<App />);
  await screen.findByRole('heading', { level: 1 });
  const column = within(screen.getByRole('region', { name: 'In progress' }));
  await userEvent.click(column.getByRole('button', { name: 'Google sign-in' }));
  expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull();
});
