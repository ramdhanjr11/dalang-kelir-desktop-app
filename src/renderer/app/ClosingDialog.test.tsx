import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { installFakeDalang } from '../test/fake-dalang';
import { ClosingDialog } from './ClosingDialog';

function askToClose() {
  const dalang = installFakeDalang();
  render(<ClosingDialog />);
  expect(screen.queryByRole('dialog')).toBeNull();
  act(() => {
    dalang.announceClosing();
  });
  return dalang;
}

it.each([
  ['Keep working', true],
  ['Stop and close', false],
])('passes on the choice "%s"', async (name, keepWorking) => {
  const dalang = askToClose();
  await userEvent.click(screen.getByRole('button', { name }));
  expect(dalang.closeApp).toHaveBeenCalledExactlyOnceWith({ keepWorking, language: 'en' });
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('stays open after Cancel', async () => {
  const dalang = askToClose();
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(dalang.closeApp).not.toHaveBeenCalled();
});
