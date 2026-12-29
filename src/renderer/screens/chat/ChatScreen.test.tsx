import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { Chat } from '../../../shared/chat';
import { defaultRules } from '../../../shared/rules';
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
  const log = within(await screen.findByRole('log', { name: 'Chat' }));
  return { dalang, log, field: screen.getByRole('textbox', { name: 'Message to Dalang' }) };
}

it('shows who said what, and problems in plain words', async () => {
  const { log } = await openChat();
  const whole = screen.getByRole('log', { name: 'Chat' }).textContent;
  expect(whole).toMatch(/^You: Add a price filterDalangBima is on it\./);
  expect(log.queryByText(/^The usage limit of this Claude account/)).not.toBeNull();
});

it('shows an answer with its formatting, without HTML or images', async () => {
  const text = [
    '**Bold** <img src="https://a.test/1.png"> ![a cat](https://a.test/2.png)',
    '',
    '| Agent | Task |',
    '|---|---|',
    '| Bima | Filter |',
    '',
    '```',
    'npm test',
    '```',
  ].join('\n');
  const messages: Chat['messages'] = [{ id: '1', createdAt: '', from: 'dalang', text }];
  const { log } = await openChat({ messages, isThinking: false });
  expect(log.getByText('Bold').tagName).toBe('STRONG');
  expect(log.getAllByRole('row')).toHaveLength(2);
  expect(log.getByText('npm test').tagName).toBe('CODE');
  expect(log.queryByRole('img')).toBeNull();
  expect(log.queryByText(/a cat/)).not.toBeNull();
});

it('opens a link outside the app and shows where it goes', async () => {
  const text = '[Read this](https://example.com/a) or [not this](javascript:alert(1))';
  const messages: Chat['messages'] = [{ id: '1', createdAt: '', from: 'dalang', text }];
  const { dalang, log } = await openChat({ messages, isThinking: false });
  await userEvent.click(log.getByText('not this'));
  expect(dalang.openLink).not.toHaveBeenCalled();
  const link = log.getByRole('link', { name: 'Read this' });
  expect(link.title).toBe('https://example.com/a');
  await userEvent.click(link);
  expect(dalang.openLink).toHaveBeenCalledExactlyOnceWith({ url: 'https://example.com/a' });
});

it('copies an answer as it was written', async () => {
  const { dalang, log } = await openChat();
  await userEvent.click(log.getByRole('button', { name: 'Copy answer' }));
  expect(dalang.copyText).toHaveBeenCalledExactlyOnceWith({ text: 'Bima is on it.' });
  expect(await log.findByText('Copied')).not.toBeNull();
});

it('folds what Dalang did into one line', async () => {
  const steps = [
    { tool: 'read_board', detail: '' },
    { tool: 'Read', detail: 'cart.ts' },
    { tool: 'Read', detail: 'price.ts' },
  ];
  const messages: Chat['messages'] = [{ id: '1', createdAt: '', from: 'work', steps }];
  const { log } = await openChat({ messages, isThinking: false });
  const line = log.getByText('3 steps: Read the board, Read a file');
  const details = line.closest('details');
  expect(details?.open).toBe(false);
  await userEvent.click(line);
  expect(details?.open).toBe(true);
  expect(within(log.getByRole('list')).queryByText('price.ts')).not.toBeNull();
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
    files: [],
  });
  expect(field).toHaveProperty('value', '');
});

it('does not send an empty message', async () => {
  const { dalang, field } = await openChat();
  await userEvent.type(field, '  {Enter}');
  expect(screen.queryByText('Write a message first.')).not.toBeNull();
  expect(dalang.sendMessage).not.toHaveBeenCalled();
});

it('chooses the model of Dalang and keeps the other rules', async () => {
  const { dalang } = await openChat({ ...chat, contextPercent: 48 });
  expect(screen.queryByText('48% context used')).not.toBeNull();
  const model = await screen.findByRole('combobox', { name: 'Model of Dalang' });
  await userEvent.selectOptions(model, 'Sonnet 5.6');
  expect(dalang.setRules).toHaveBeenCalledExactlyOnceWith({
    projectId: 'store',
    rules: { ...defaultRules, dalangModel: 'claude-sonnet-5-6' },
  });
});

it('goes on with another account only after explaining it', async () => {
  const { dalang } = await openChat();
  await userEvent.click(screen.getByRole('button', { name: 'Change account' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Go on with another account' }));
  expect(dalang.handOverChat).not.toHaveBeenCalled();
  await userEvent.click(dialog.getByRole('button', { name: 'Go on with this conversation' }));
  expect(dalang.handOverChat).toHaveBeenCalledExactlyOnceWith({ projectId: 'store' });
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('suggests a message while nothing is typed', async () => {
  const { dalang, field } = await openChat();
  await userEvent.type(field, 'x');
  expect(screen.queryByRole('button', { name: 'Summarise today' })).toBeNull();
  await userEvent.clear(field);
  await userEvent.click(screen.getByRole('button', { name: 'Summarise today' }));
  expect(dalang.sendMessage).toHaveBeenCalledExactlyOnceWith({
    projectId: 'store',
    text: 'Summarise today',
    files: [],
  });
});

it('keeps an unsent message while another view is open', async () => {
  const { field } = await openChat();
  await userEvent.type(field, 'Half a though');
  await userEvent.click(screen.getByRole('button', { name: 'Full board' }));
  expect(screen.queryByRole('textbox', { name: 'Message to Dalang' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Back to chat' }));
  const again = await screen.findByRole('textbox', { name: 'Message to Dalang' });
  expect(again).toHaveProperty('value', 'Half a though');
});

it('gives the message back when sending failed', async () => {
  const { dalang, field } = await openChat();
  dalang.sendMessage.mockResolvedValue({ ok: false, reason: 'failed' });
  await userEvent.type(field, 'Hello{Enter}');
  expect(field).toHaveProperty('value', 'Hello');
  expect(screen.queryByText(/^That did not work/)).not.toBeNull();
});

it('shows an answer while it is written, until the finished one is there', async () => {
  const { dalang, log } = await openChat({ ...chat, isThinking: true });
  const write = (projectId: string, after: string, text: string) => {
    act(() => {
      dalang.announceDraft({ projectId, after, text });
    });
  };
  write('other', '3', 'Of another project');
  write('store', '2', 'Too old');
  expect(log.queryByText('Dalang is thinking…')).not.toBeNull();
  write('store', '3', 'The **filter**');
  expect(log.getByText('filter').tagName).toBe('STRONG');
  expect(log.queryByText('Dalang is thinking…')).toBeNull();

  const finished = { id: '4', createdAt: '', from: 'dalang', text: 'The filter works.' } as const;
  const messages = [...chat.messages, finished];
  dalang.getChat.mockResolvedValue({ ok: true, value: { messages, isThinking: false } });
  act(() => {
    dalang.announceChange();
  });
  expect(await log.findByText('The filter works.')).not.toBeNull();
  expect(log.queryByText('filter')).toBeNull();
});

it('stops an answer and says so', async () => {
  const stopped = { id: '4', createdAt: '', from: 'dalang', text: 'The fil', isStopped: true };
  const messages = [...chat.messages, stopped as Chat['messages'][number]];
  const { dalang, log } = await openChat({ messages, isThinking: true });
  await userEvent.click(screen.getByRole('button', { name: 'Stop' }));
  expect(dalang.stopAnswer).toHaveBeenCalledExactlyOnceWith({ projectId: 'store' });
  expect(log.queryByText('You stopped this answer.')).not.toBeNull();
});

it('shows that Dalang is thinking', async () => {
  const { dalang, log } = await openChat();
  dalang.getChat.mockResolvedValue({ ok: true, value: { ...chat, isThinking: true } });
  act(() => {
    dalang.announceChange();
  });
  expect(await log.findByText('Dalang is thinking…')).not.toBeNull();
});

it('lets the user sign in to Claude where it is missing', async () => {
  const { dalang, log } = await openChat({
    isThinking: false,
    messages: [{ id: '1', createdAt: '', from: 'app', failure: 'signed_out', detail: '' }],
  });
  const button = log.getByRole('button', { name: 'Sign in to Claude' });
  dalang.signInToClaude.mockResolvedValueOnce({ ok: false, reason: 'sign_in_stopped' });
  await userEvent.click(button);
  await screen.findByText(/^The sign-in was stopped/);
  await userEvent.click(button);
  await screen.findByText('Claude is signed in. You can go on.');
});
