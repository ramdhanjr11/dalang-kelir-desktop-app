import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

async function renderEmptyApp() {
  const dalang = installFakeDalang();
  dalang.listProjects.mockResolvedValue({ ok: true, value: [] });
  render(<App />);
  await screen.findByRole('heading', { name: 'Add a Dalang' });
  return dalang;
}

const create = () => userEvent.click(screen.getByRole('button', { name: 'Create Dalang' }));

it('asks for a name, then for a folder', async () => {
  const dalang = await renderEmptyApp();
  await create();
  expect(screen.queryByText('Give the project a name first.')).not.toBeNull();
  await userEvent.type(screen.getByRole('textbox', { name: 'Project name' }), 'Store');
  await create();
  expect(screen.queryByText('Choose the folder Dalang should work in.')).not.toBeNull();
  expect(dalang.addProject).not.toHaveBeenCalled();
});

it('creates the project with the chosen folder', async () => {
  const dalang = await renderEmptyApp();
  await userEvent.type(screen.getByRole('textbox', { name: 'Project name' }), 'Store');
  await userEvent.click(screen.getByRole('button', { name: 'Choose folder' }));
  await create();
  expect(dalang.addProject).toHaveBeenCalledExactlyOnceWith({
    name: 'Store',
    folder: 'C:/store',
    repository: undefined,
  });
});

it('explains a refusal at the field it belongs to', async () => {
  const dalang = await renderEmptyApp();
  dalang.addProject.mockResolvedValue({ ok: false, reason: 'name_taken' });
  await userEvent.type(screen.getByRole('textbox', { name: 'Project name' }), 'Store');
  await userEvent.click(screen.getByRole('button', { name: 'Choose folder' }));
  await create();
  const field = screen.getByRole('textbox', { name: 'Project name' });
  expect(field.getAttribute('aria-invalid')).toBe('true');
});

it('offers to create a missing repository', async () => {
  const dalang = await renderEmptyApp();
  dalang.addProject.mockResolvedValueOnce({ ok: false, reason: 'no_repository' });
  await userEvent.type(screen.getByRole('textbox', { name: 'Project name' }), 'Store');
  await userEvent.click(screen.getByRole('button', { name: 'Choose folder' }));
  await create();
  const waiting = Promise.withResolvers<never>();
  dalang.addProject.mockReturnValueOnce(waiting.promise);
  await userEvent.click(await screen.findByRole('button', { name: 'Create it and go on' }));
  expect(screen.getByText(/A large folder can take some minutes/)).toBeTruthy();
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Creating…' }).disabled).toBe(true);
  expect(dalang.addProject).toHaveBeenLastCalledWith({
    name: 'Store',
    folder: 'C:/store',
    repository: 'create',
  });
});
