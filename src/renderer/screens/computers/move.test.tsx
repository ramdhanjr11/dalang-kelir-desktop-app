import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { Elsewhere } from '../../../shared/board';
import { App } from '../../app/App';
import { createBoard, installFakeDalang } from '../../test/fake-dalang';

const press = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole('button', { name }));

async function openProject(elsewhere?: Elsewhere) {
  const dalang = installFakeDalang();
  dalang.getBoard.mockResolvedValue({ ok: true, value: { ...createBoard(), elsewhere } });
  const projects = await dalang.listProjects();
  if (projects.ok) {
    const value = projects.value.map((project) => ({ ...project, elsewhere }));
    dalang.listProjects.mockResolvedValue({ ok: true, value });
  }
  const computers = [{ id: 'a', name: 'DESK', isThis: true }];
  dalang.getSync.mockResolvedValue({ ok: true, value: { status: 'ready', computers } });
  render(<App />);
  return dalang;
}

it('says what is pushed and what stays before a move', async () => {
  const dalang = await openProject();
  dalang.checkRelease.mockResolvedValue({ ok: true, value: { unsent: 2, hasOwnWork: true } });
  await press('Computers');
  const [first] = await screen.findAllByRole('button', { name: /^Prepare to move/ });
  if (first) await userEvent.click(first);
  await screen.findByText('The work of 2 tasks will be pushed, each to its own branch.');
  expect(screen.queryByText(/^You have changes of your own/)).not.toBeNull();
  dalang.releaseProject.mockResolvedValueOnce({ ok: false, reason: 'push_failed' });
  await press('Prepare to move');
  await screen.findByText(/^The work could not be pushed/);
  await press('Prepare to move');
  await screen.findByText(/is ready\. Choose “Continue here”/);
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('warns before it takes a project from a computer that did not prepare it', async () => {
  const dalang = await openProject({ computer: 'LAPTOP', isReleased: false });
  const missing = { isSignedIn: false, missingKeys: ['Work'] };
  dalang.checkTake.mockResolvedValue({ ok: true, value: missing });
  await press(/^Continue .* here$/);
  await screen.findByText(/^LAPTOP has not prepared the move/);
  await screen.findByText(/^Claude Code is not signed in/);
  await screen.findByText(/^The key is missing on this computer for: Work/);
  await press('Continue here');
  await screen.findByText('Choose the folder Dalang should work in.');
  expect(dalang.takeProject).not.toHaveBeenCalled();
  await press('Choose folder');
  await press('Continue here');
  await screen.findByText(/now runs on this computer/);
  expect(dalang.takeProject.mock.calls[0]?.[0].folder).toBe('C:/store');
});

it('says when a project is ready to move', async () => {
  await openProject({ computer: 'LAPTOP', isReleased: true });
  await screen.findByText(/^This project is ready to move/);
  await press(/^Continue .* here$/);
  await screen.findByText(/^Everything is ready/);
  expect(screen.queryByText(/has not prepared/)).toBeNull();
});
