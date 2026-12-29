import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { installFakeDalang } from '../test/fake-dalang';
import { App } from './App';
import { readNoticeChoice } from './notice-settings';

it('switches a kind of notification off and remembers it', async () => {
  const dalang = installFakeDalang();
  render(<App />);
  await screen.findByRole('button', { name: 'Rules' });
  act(() => {
    // A click on a notification about several tasks.
    dalang.clickNotice(null);
  });
  await userEvent.click(await screen.findByRole('button', { name: 'Notifications' }));
  const done = within(screen.getByRole('radiogroup', { name: 'A task is done' }));
  await userEvent.click(done.getByRole('radio', { name: 'Off' }));
  const kinds = { waiting: true, done: false, failed: true };
  expect(dalang.setNotices).toHaveBeenLastCalledWith({ language: 'en', kinds });
  expect(readNoticeChoice()).toEqual(kinds);
});
