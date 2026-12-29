import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from '../../app/App';
import { createBoard, installFakeDalang } from '../../test/fake-dalang';

const { project } = createBoard();
const { id: projectId, folder } = project;

async function openDialog() {
  const dalang = installFakeDalang();
  render(<App />);
  await screen.findByRole('heading', { level: 1 });
  await userEvent.click(screen.getByRole('button', { name: 'Change project' }));
  return dalang;
}
const press = (name: string) =>
  userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }));

it('renames a project and says why a name is refused', async () => {
  const dalang = await openDialog();
  const name = screen.getByRole('textbox', { name: 'Project name' });
  await userEvent.clear(name);
  await userEvent.type(name, 'Shop');
  dalang.changeProject.mockResolvedValueOnce({ ok: false, reason: 'name_taken' });
  await press('Save');
  expect(name.getAttribute('aria-invalid')).toBe('true');
  await press('Save');
  expect(dalang.changeProject).toHaveBeenLastCalledWith({ projectId, name: 'Shop', folder });
  expect(screen.queryByText('Shop saved.')).not.toBeNull();
});

it('archives a project and can undo it', async () => {
  const dalang = await openDialog();
  dalang.archiveProject.mockResolvedValueOnce({ ok: false, reason: 'still_working' });
  await press('Archive');
  expect(screen.queryByText(/^Someone is still working/)).not.toBeNull();
  await press('Archive');
  expect(dalang.archiveProject).toHaveBeenLastCalledWith({ projectId });
  await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(dalang.bringBackProject).toHaveBeenCalledWith({ projectId });
});

it('brings back a project when none is left', async () => {
  const dalang = installFakeDalang();
  dalang.listProjects.mockResolvedValue({ ok: true, value: [] });
  dalang.listArchived.mockResolvedValue({ ok: true, value: [project] });
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: `Bring back ${project.name}` }));
  expect(dalang.bringBackProject).toHaveBeenCalledWith({ projectId });
});
