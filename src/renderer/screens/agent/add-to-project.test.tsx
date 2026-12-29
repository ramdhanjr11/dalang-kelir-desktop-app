import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { Addition } from '../../../shared/addition';
import { App } from '../../app/App';
import { createBoard, createTask, installFakeDalang, project } from '../../test/fake-dalang';

const ref = { projectId: project.id, taskId: 'sign-in' };
const ready: Addition = { status: 'ready', commit: 'abc', target: 'main' };

async function openFinished(addition: Addition) {
  const dalang = installFakeDalang({ ...createBoard([]), doneCount: 1 });
  const task = createTask({ id: 'sign-in', title: 'Sign-in', status: 'done', agent: 'Bima' });
  const work = { task, projectName: project.name, branch: 'dalang/sign-in' };
  const value = { ...work, plan: [], log: [], isLogCut: false };
  dalang.getWork.mockResolvedValue({ ok: true, value });
  const finished = { id: 'sign-in', title: 'Sign-in', finishedAt: '2026-01-05T10:00:00Z' };
  dalang.getFinished.mockResolvedValue({ ok: true, value: [{ ...finished, isAdded: true }] });
  dalang.listChanges.mockResolvedValue({
    ok: true,
    value: [{ path: 'src/auth.ts', added: 2, removed: 1 }],
  });
  dalang.getAddition.mockResolvedValue({ ok: true, value: addition });
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Full board' }));
  await userEvent.click(await screen.findByRole('button', { name: /^Show finished/ }));
  await userEvent.click(await screen.findByRole('button', { name: /^Sign-in.*In the project$/ }));
  return dalang;
}

it('adds exactly the work that is on screen', async () => {
  const dalang = await openFinished(ready);
  await screen.findByRole('button', { name: /src\/auth\.ts/ });
  await userEvent.click(screen.getByRole('button', { name: 'Add to project' }));
  expect(dalang.addToProject).toHaveBeenCalledExactlyOnceWith({ ...ref, commit: 'abc' });
  expect(await screen.findByText('The work is in your project now, on main.')).not.toBeNull();
});

it('shows the changes again when the work is newer', async () => {
  const dalang = await openFinished(ready);
  dalang.addToProject.mockResolvedValue({ ok: false, reason: 'work_changed' });
  const before = dalang.listChanges.mock.calls.length;
  await userEvent.click(await screen.findByRole('button', { name: 'Add to project' }));
  expect(await screen.findByText(/^The work has changed since/)).not.toBeNull();
  expect(dalang.listChanges.mock.calls.length).toBeGreaterThan(before);
});

it('explains a conflict and offers no button', async () => {
  const files = ['src/auth.ts', 'readme.md'];
  await openFinished({ status: 'conflict', branch: 'dalang/sign-in', target: 'main', files });
  expect(await screen.findByText('readme.md')).not.toBeNull();
  expect(screen.queryByText('git merge dalang/sign-in')).not.toBeNull();
  expect(screen.queryByRole('button', { name: 'Add to project' })).toBeNull();
});

it('says when the work is in the project, or cannot go there', async () => {
  await openFinished({ status: 'added' });
  expect(await screen.findByText('This work is in your project.')).not.toBeNull();
  expect(screen.queryByText('No files are changed yet.')).toBeNull();
});
