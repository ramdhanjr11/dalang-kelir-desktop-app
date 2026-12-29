import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { createSummary, installFakeDalang, project, succeed } from '../test/fake-dalang';
import { App } from './App';

it('keeps the choice of a project on this computer', async () => {
  const dalang = installFakeDalang();
  const { unmount } = render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Rules' }));
  expect(dalang.setAwake).toHaveBeenLastCalledWith({ projectsOff: [] });
  const choice = within(await screen.findByRole('radiogroup', { name: 'While agents work' }));
  await userEvent.click(choice.getByRole('radio', { name: 'As usual' }));
  expect(dalang.setAwake).toHaveBeenLastCalledWith({ projectsOff: [project.id] });
  expect(dalang.setRules).not.toHaveBeenCalled();
  unmount();
  dalang.setAwake.mockClear();
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Rules' }));
  expect(dalang.setAwake).toHaveBeenCalledWith({ projectsOff: [project.id] });
  const saved = await screen.findByRole<HTMLInputElement>('radio', { name: 'As usual' });
  expect(saved.checked).toBe(true);
});

it('names the projects that keep the screen on', async () => {
  const dalang = installFakeDalang();
  dalang.listProjects.mockImplementation(() =>
    succeed([createSummary({ isKeepingAwake: true }), createSummary({ id: 'blog', name: 'Blog' })]),
  );
  render(<App />);
  const status = await screen.findByText('The screen stays on for');
  expect(status.textContent).toContain('Online store');
  expect(status.textContent).not.toContain('Blog');
});
