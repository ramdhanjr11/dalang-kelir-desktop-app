import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { Chat } from '../../../shared/chat';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

it('asks for earlier messages only when there are some', async () => {
  const message = { id: '1', createdAt: '', from: 'you', text: 'Add a filter' } as const;
  const chat: Chat = { isThinking: false, messages: [message] };
  const dalang = installFakeDalang();
  dalang.getChat.mockResolvedValue({ ok: true, value: { ...chat, hasOlder: true } });
  render(<App />);
  const log = within(await screen.findByRole('log', { name: 'Chat' }));
  expect(dalang.getChat).toHaveBeenLastCalledWith({ projectId: 'store', limit: 100 });
  dalang.getChat.mockResolvedValue({ ok: true, value: chat });
  await userEvent.click(log.getByRole('button', { name: 'Show earlier messages' }));
  expect(dalang.getChat).toHaveBeenLastCalledWith({ projectId: 'store', limit: 101 });
  expect(log.queryByRole('button', { name: 'Show earlier messages' })).toBeNull();
});
