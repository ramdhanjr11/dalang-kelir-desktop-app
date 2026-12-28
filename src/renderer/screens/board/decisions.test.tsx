import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { App } from '../../app/App';
import { createBoard, createTask, installFakeDalang } from '../../test/fake-dalang';

const board = createBoard([
  createTask({
    id: '1',
    title: 'Google sign-in',
    status: 'needs_you',
    agent: 'Bima',
    pendingAction: {
      id: 'a1',
      kind: 'push',
      target: 'https://github.com/me/store.git',
      command: 'git push origin abc123:refs/heads/dalang/1',
      reason: 'The work is ready to review.',
    },
  }),
]);

async function renderBanner() {
  const dalang = installFakeDalang(board);
  render(<App />);
  const banner = within(await screen.findByRole('region', { name: 'Needs your decision' }));
  return { dalang, banner };
}

const answer = { projectId: 'store', taskId: '1', actionId: 'a1' };

it('shows the action, target, effect and exact command', async () => {
  const { banner } = await renderBanner();
  expect(banner.queryByText('Let Bima push its work?')).not.toBeNull();
  expect(banner.queryByText(/The work is ready to review/)).not.toBeNull();
  expect(banner.queryByText(/out of this computer, to https:\/\/github.com\/me/)).not.toBeNull();
  expect(banner.queryByText('git push origin abc123:refs/heads/dalang/1')).not.toBeNull();
});

it('approves the action that is shown', async () => {
  const { dalang, banner } = await renderBanner();
  await userEvent.click(banner.getByRole('button', { name: 'Approve push' }));
  expect(dalang.decideAction).toHaveBeenCalledExactlyOnceWith({ ...answer, isApproved: true });
});

it('denies it with a message for the agent', async () => {
  const { dalang, banner } = await renderBanner();
  await userEvent.click(banner.getByRole('button', { name: 'Deny' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Deny this request?' }));
  await userEvent.type(dialog.getByRole('textbox'), 'Run the tests first');
  await userEvent.click(dialog.getByRole('button', { name: 'Deny' }));
  expect(dalang.decideAction).toHaveBeenCalledExactlyOnceWith({
    ...answer,
    isApproved: false,
    message: 'Run the tests first',
  });
});

it('says when the action is no longer there', async () => {
  const { dalang, banner } = await renderBanner();
  dalang.decideAction.mockResolvedValue({ ok: false, reason: 'not_found' });
  await userEvent.click(banner.getByRole('button', { name: 'Approve push' }));
  expect(banner.getByRole('alert').textContent).toMatch(/no longer exists/);
});

it('offers Always for pushing only', async () => {
  const { dalang } = await renderBanner();
  await userEvent.click(screen.getByRole('button', { name: 'Permissions' }));
  const optionsOf = (name: string) =>
    within(screen.getByRole('combobox', { name })).getAllByRole('option').length;
  expect(optionsOf('Push work')).toBe(3);
  expect(optionsOf('Run commands')).toBe(2);
  expect(optionsOf('Delete files')).toBe(2);
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Delete files' }), 'ask');
  expect(dalang.setPermission).toHaveBeenCalledExactlyOnceWith({
    projectId: 'store',
    action: 'delete',
    level: 'ask',
  });
});
