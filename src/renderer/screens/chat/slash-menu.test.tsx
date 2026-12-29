import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

async function openChat() {
  const dalang = installFakeDalang();
  render(<App />);
  const field = await screen.findByRole<HTMLTextAreaElement>('textbox', {
    name: 'Message to Dalang',
  });
  return { dalang, field };
}

it('filters the commands, and runs the chosen one with Enter', async () => {
  const { dalang, field } = await openChat();
  await userEvent.type(field, '/');
  const list = within(screen.getByRole('listbox', { name: 'Commands' }));
  expect(list.getAllByRole('option')).toHaveLength(10);
  await userEvent.type(field, 'r{ArrowDown}');
  const chosen = list.getByRole('option', { selected: true });
  expect(chosen.textContent).toMatch(/^\/rules/);
  expect(field.getAttribute('aria-activedescendant')).toBe(chosen.id);
  await userEvent.keyboard('{Enter}');
  await screen.findByRole('heading', { level: 1, name: /Rules/ });
  expect(dalang.sendMessage).not.toHaveBeenCalled();
});

it('closes with Escape, and sends an unknown command as a message', async () => {
  const { dalang, field } = await openChat();
  await userEvent.type(field, '/ta{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  await userEvent.type(field, 'ble{Enter}');
  expect(dalang.sendMessage).toHaveBeenCalledExactlyOnceWith({
    projectId: 'store',
    text: '/table',
    files: [],
  });
});

it('opens a new card with the title that was typed', async () => {
  const { field } = await openChat();
  await userEvent.type(field, '/issue Cart crash{Enter}');
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Title' }).value).toBe('Cart crash');
  expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Issues' }).checked).toBe(true);
  expect(field.value).toBe('');
});

it('takes a command with Tab or the mouse', async () => {
  const { dalang, field } = await openChat();
  await userEvent.type(field, '/new{Tab}');
  expect(dalang.handOverChat).toHaveBeenCalledExactlyOnceWith({ projectId: 'store' });
  await userEvent.type(field, '/');
  await userEvent.click(screen.getByRole('option', { name: /^\/stop/ }));
  expect(dalang.stopAnswer).toHaveBeenCalledOnce();
  expect(dalang.stopAll).toHaveBeenCalledOnce();
});
