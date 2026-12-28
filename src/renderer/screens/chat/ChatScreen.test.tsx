import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { Chat } from '../../../shared/chat';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

const chat: Chat = {
  isThinking: false,
  messages: [
    { id: '1', createdAt: '', from: 'you', text: 'Add a price filter' },
    { id: '2', createdAt: '', from: 'dalang', text: 'Bima is on it.' },
    { id: '3', createdAt: '', from: 'app', failure: 'usage_limit', detail: '' },
  ],
};

async function openChat(shown: Chat = chat) {
  const dalang = installFakeDalang();
  dalang.getChat.mockResolvedValue({ ok: true, value: shown });
  render(<App />);
  await userEvent.click(await screen.findByRole('radio', { name: 'Chat' }));
  const log = within(await screen.findByRole('log', { name: 'Chat' }));
  return { dalang, log, field: screen.getByRole('textbox', { name: 'Message to Dalang' }) };
}

it('shows who said what, and problems in plain words', async () => {
  const { log } = await openChat();
  expect(log.getByText('Bima is on it.').parentElement?.textContent).toBe('Dalang: Bima is on it.');
  expect(log.queryByText(/^The usage limit of this Claude account/)).not.toBeNull();
});

it('explains what to do in an empty chat', async () => {
  const { log } = await openChat({ messages: [], isThinking: false });
  expect(log.queryByText(/^Tell Dalang what you want/)).not.toBeNull();
});

it('sends with Enter and starts a new line with Shift+Enter', async () => {
  const { dalang, field } = await openChat();
  await userEvent.type(field, 'One{Shift>}{Enter}{/Shift}Two{Enter}');
  expect(dalang.sendMessage).toHaveBeenCalledExactlyOnceWith({
    projectId: 'store',
    text: 'One\nTwo',
  });
  expect(field).toHaveProperty('value', '');
});

it('does not send an empty message', async () => {
  const { dalang, field } = await openChat();
  await userEvent.type(field, '  {Enter}');
  expect(screen.queryByText('Write a message first.')).not.toBeNull();
  expect(dalang.sendMessage).not.toHaveBeenCalled();
});

it('gives the message back when sending failed', async () => {
  const { dalang, field } = await openChat();
  dalang.sendMessage.mockResolvedValue({ ok: false, reason: 'failed' });
  await userEvent.type(field, 'Hello{Enter}');
  expect(field).toHaveProperty('value', 'Hello');
  expect(screen.queryByText(/^That did not work/)).not.toBeNull();
});

it('shows that Dalang is thinking', async () => {
  const { dalang, log } = await openChat();
  dalang.getChat.mockResolvedValue({ ok: true, value: { ...chat, isThinking: true } });
  act(() => {
    dalang.announceChange();
  });
  expect(await log.findByText('Dalang is thinking…')).not.toBeNull();
});
