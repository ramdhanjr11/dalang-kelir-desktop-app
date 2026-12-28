import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { createSummary, installFakeDalang } from '../../test/fake-dalang';

// The pretend browser has no layout and cannot scroll.
beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

const named = (name: string, isPinned: boolean) =>
  createSummary({ id: name.toLowerCase(), name, isPinned });

async function openApp() {
  const dalang = installFakeDalang();
  const value = [named('Store', true), named('Blog', true), named('Taxes', false)];
  dalang.listProjects.mockResolvedValue({ ok: true, value });
  render(<App />);
  await screen.findByRole('button', { name: 'Search' });
  return dalang;
}
const press = (keys: string) => userEvent.keyboard(keys);
/** The browser puts the focus in the field. The pretend one of these tests does not. */
const find = (text: string) =>
  userEvent.type(screen.getByRole('combobox', { name: 'Project, screen or action' }), text);
const found = () => within(screen.getByRole('listbox', { name: 'Found' })).queryAllByRole('option');
const options = () => found().map(({ textContent }) => textContent);
const isCurrent = (name: RegExp) =>
  screen.getByRole('button', { name }).getAttribute('aria-current') === 'page';

it('finds a screen and opens it with the keyboard only', async () => {
  await openApp();
  await press('{Control>}k{/Control}');
  await find('usa{Enter}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(await screen.findByRole('heading', { level: 1, name: 'Usage' })).not.toBeNull();
});

it('finds every project, also one that is not on the left', async () => {
  const dalang = await openApp();
  await press('{Control>}k{/Control}');
  await find('project');
  expect(options()).toEqual(['StoreProjectCtrl+1', 'BlogProjectCtrl+2', 'TaxesProject']);
  await press('{ArrowUp}{Enter}');
  expect(dalang.getBoard).toHaveBeenLastCalledWith({ projectId: 'taxes' });
});

it('says when nothing was found, and Enter does nothing then', async () => {
  await openApp();
  await press('{Control>}k{/Control}');
  await find('zzz{Enter}');
  const dialog = within(screen.getByRole('dialog', { name: 'Search or run' }));
  expect(dialog.queryByText('Nothing has this in its name.')).not.toBeNull();
});

it('goes straight to a project, the Inbox and the panel', async () => {
  await openApp();
  await press('{Control>}2{/Control}');
  expect(isCurrent(/^Blog/)).toBe(true);
  await press('{Control>}i{/Control}');
  expect(isCurrent(/^Inbox/)).toBe(true);
  await press('{Control>}d{/Control}');
  expect(await screen.findByRole('radio', { name: 'Changes' })).toHaveProperty('checked', true);
});

it('stays out of the way while typing and while a dialog is open', async () => {
  await openApp();
  const field = await screen.findByRole('textbox');
  await userEvent.type(field, 'kid 1');
  expect(field).toHaveProperty('value', 'kid 1');
  // AltGr types a character on many keyboards and arrives as Ctrl with Alt.
  fireEvent.keyDown(field, { key: 'e', ctrlKey: true, altKey: true });
  expect(screen.getByRole('radio', { name: 'Agent' })).toHaveProperty('checked', false);
  await userEvent.click(screen.getByRole('button', { name: 'Add a task' }));
  await press('{Control>}i{/Control}');
  expect(isCurrent(/^Inbox/)).toBe(false);
});

it('offers to stop all agents only when someone is working', async () => {
  const dalang = await openApp();
  await press('{Control>}k{/Control}');
  await find('stop');
  expect(found()).toHaveLength(0);
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  const value = [createSummary({ running: 1 })];
  dalang.listProjects.mockResolvedValue({ ok: true, value });
  dalang.announceChange();
  await screen.findByRole('button', { name: 'Stop all agents' });
  await press('{Control>}k{/Control}');
  await find('stop{Enter}');
  expect(dalang.stopAll).toHaveBeenCalledOnce();
});
