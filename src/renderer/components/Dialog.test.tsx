import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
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
