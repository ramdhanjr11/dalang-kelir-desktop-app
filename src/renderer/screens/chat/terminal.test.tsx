import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { createSummary, installFakeDalang } from '../../test/fake-dalang';

/** The screen itself needs a real window. `tests/e2e/terminal.test.ts` covers it. */
vi.mock('./open-screen', () => ({ openScreen: () => () => undefined }));

afterEach(() => {
  localStorage.clear();
});

const field = () => screen.queryByRole('textbox', { name: 'Message to Dalang' });

it('opens the conversation in Claude Code with the button or a command', async () => {
  const dalang = installFakeDalang();
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Open in Claude Code' }));
  expect(dalang.openChatTerminal).toHaveBeenCalledExactlyOnceWith({ projectId: 'store' });
  dalang.openChatTerminal.mockResolvedValue({ ok: false, reason: 'signed_out' });
  await userEvent.type(field() ?? document.body, '/terminal{Enter}');
  expect(await screen.findByText(/^Claude is signed out/)).toBeTruthy();
});

it('lets only one place write, and takes the conversation back', async () => {
  const dalang = installFakeDalang();
  const value = { messages: [], isThinking: false, isInTerminal: true };
  dalang.getChat.mockResolvedValue({ ok: true, value });
  render(<App />);
  await screen.findByRole('heading', { name: 'Claude Code' });
  expect(field()).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Back to the chat' }));
  expect(dalang.closeChatTerminal).toHaveBeenCalledExactlyOnceWith({ projectId: 'store' });
});

it('opens a chosen project in Claude Code only if the user wants that', async () => {
  const dalang = installFakeDalang();
  const other = createSummary({ id: 'blog', name: 'Blog' });
  const away = createSummary({
    id: 'away',
    name: 'Away',
    elsewhere: { computer: 'Laptop', isReleased: false },
  });
  dalang.listProjects.mockResolvedValue({ ok: true, value: [createSummary(), other, away] });
  const value = { messages: [], isThinking: false, isInTerminal: true };
  dalang.getChat.mockResolvedValue({ ok: true, value });
  render(<App />);
  const choose = async (name: RegExp) => {
    await userEvent.click(await screen.findByRole('button', { name }));
    await screen.findByRole('radio', { name: 'Claude Code' });
  };
  await choose(/^Blog/);
  expect(dalang.openChatTerminal).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('radio', { name: 'Claude Code' }));
  await choose(/^Online store/);
  expect(dalang.openChatTerminal).toHaveBeenCalledExactlyOnceWith({ projectId: 'store' });
  await choose(/^Online store/);
  await choose(/^Away/);
  expect(dalang.openChatTerminal).toHaveBeenCalledOnce();
});
