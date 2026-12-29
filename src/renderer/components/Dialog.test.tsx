import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { CloseButton } from './CloseButton';
import { Dialog } from './Dialog';

function renderDialog() {
  const onClose = vi.fn();
  render(
    <Dialog title="Add a Dalang" onClose={onClose}>
      <p>Content</p>
    </Dialog>,
  );
  return { onClose, dialog: screen.getByRole('dialog', { name: 'Add a Dalang' }) };
}

it('asks to close when Esc is pressed', () => {
  const { onClose, dialog } = renderDialog();
  // The browser turns Esc into a cancel event.
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
  expect(onClose).toHaveBeenCalledOnce();
});

it('asks to close on a click outside, not inside', () => {
  const { onClose, dialog } = renderDialog();
  fireEvent.mouseDown(screen.getByText('Content'));
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.mouseDown(dialog);
  expect(onClose).toHaveBeenCalledOnce();
});

it('keeps typed text until the user agrees to lose it', async () => {
  const onClose = vi.fn();
  render(
    <Dialog title="Add a task" onClose={onClose}>
      <input aria-label="Title" />
      <CloseButton>Cancel</CloseButton>
    </Dialog>,
  );
  const dialog = screen.getByRole('dialog', { name: 'Add a task' });
  const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
  await userEvent.type(screen.getByRole('textbox'), 'Sign-in');
  fireEvent.mouseDown(dialog);
  await press('Cancel');
  expect(screen.getByRole('alert').textContent).toContain('Discard what you typed?');
  await press('Keep writing');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(onClose).not.toHaveBeenCalled();
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
  await press('Discard');
  expect(onClose).toHaveBeenCalledOnce();
});

it('closes at once after the text was removed again', async () => {
  const onClose = vi.fn();
  render(
    <Dialog title="Add a task" onClose={onClose}>
      <input aria-label="Title" />
      <CloseButton>Cancel</CloseButton>
    </Dialog>,
  );
  await userEvent.type(screen.getByRole('textbox'), 'a{Backspace}');
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onClose).toHaveBeenCalledOnce();
});
