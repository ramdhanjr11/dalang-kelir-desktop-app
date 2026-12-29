import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it } from 'vitest';
import type { ProjectSummary } from '../../../shared/project';
import { App } from '../../app/App';
import { createBoard, createSummary, installFakeDalang } from '../../test/fake-dalang';

const named = (name: string, change: Partial<ProjectSummary> = {}) =>
  createSummary({ id: name.toLowerCase(), name, ...change });

const projects = [
  named('Store'),
  named('Blog'),
  named('Bot'),
  named('Game', { isPinned: false, running: 2 }),
  named('Notes', { isPinned: false, needsYou: 1 }),
  named('Taxes', { isPinned: false, left: 4 }),
];

beforeEach(() => {
  localStorage.clear();
});

async function openApp() {
  const dalang = installFakeDalang();
  dalang.listProjects.mockResolvedValue({ ok: true, value: projects });
  const view = render(<App />);
  const nav = within(await screen.findByRole('navigation', { name: 'Projects' }));
  return { dalang, nav, view };
}
const shownNames = () =>
  [...document.querySelectorAll('nav button[title]')].map((button) => button.getAttribute('title'));

it('shows three projects and says when a hidden project needs you', async () => {
  const { nav } = await openApp();
  expect(shownNames()).toEqual(['Store', 'Blog', 'Bot']);
  expect(nav.getByRole('button', { name: /^All 6/ }).textContent).toContain('1 waiting for you');
});

it('puts projects that need you first and finds others by name', async () => {
  const { nav } = await openApp();
  await userEvent.click(nav.getByRole('button', { name: /^All 6/ }));
  const groups = screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent);
  expect(groups.slice(0, 3)).toEqual(['Needs you', 'Working now', 'Quiet']);
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'TAX');
  const dialog = within(screen.getByRole('dialog'));
  expect(dalangNames(dialog.getAllByRole('button'))).toEqual(['Taxes4 to go']);
  await userEvent.type(screen.getByRole('searchbox'), 'x');
  expect(dialog.queryByText('No project has this in its name.')).not.toBeNull();
});

const dalangNames = (buttons: HTMLElement[]) =>
  buttons.map(({ textContent }) => textContent).filter(Boolean);

it('opens a project in the last place and remembers it', async () => {
  const { dalang, nav, view } = await openApp();
  await userEvent.click(nav.getByRole('button', { name: /^All 6/ }));
  await userEvent.click(screen.getByRole('button', { name: /^Taxes/ }));
  expect(shownNames()).toEqual(['Store', 'Blog', 'Taxes']);
  expect(dalang.getBoard).toHaveBeenLastCalledWith({ projectId: 'taxes' });
  view.unmount();
  await openApp();
  expect(screen.getByRole('button', { name: 'Taxes' }).getAttribute('aria-current')).toBe('page');
});

it('pins and unpins', async () => {
  const { dalang, nav } = await openApp();
  await userEvent.click(nav.getByRole('button', { name: /^All 6/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Pin Taxes' }));
  expect(dalang.pinProject).toHaveBeenCalledWith({ projectId: 'taxes', isPinned: true });
  await userEvent.click(screen.getByRole('button', { name: 'Unpin Store' }));
  expect(dalang.pinProject).toHaveBeenLastCalledWith({ projectId: 'store', isPinned: false });
});

it('opens a new project right away', async () => {
  const { dalang, nav } = await openApp();
  await userEvent.click(nav.getByRole('button', { name: 'Add a Dalang' }));
  await userEvent.type(screen.getByRole('textbox', { name: 'Project name' }), 'Shop');
  await userEvent.click(screen.getByRole('button', { name: 'Choose folder' }));
  dalang.addProject.mockResolvedValue({ ok: true, value: { id: 'blog', name: '', folder: '' } });
  await userEvent.click(screen.getByRole('button', { name: 'Create Dalang' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Blog' }).getAttribute('aria-current')).toBe('page');
});

it('shows who works where and opens that agent', async () => {
  const task = { id: 'gate', title: 'Google sign-in', agent: 'Bima', needsYou: false };
  const busy = named('Blog', {
    running: 1,
    activeTasks: [{ ...task, steps: { done: 3, total: 5 } }],
  });
  projects.splice(1, 1, busy);
  const { dalang, nav } = await openApp();
  dalang.getBoard.mockResolvedValue({ ok: true, value: { ...createBoard(), project: busy } });
  await userEvent.click(nav.getByRole('button', { name: /^Bima, 3 of 5 steps/ }));
  expect(nav.getByRole('button', { name: 'Blog' }).getAttribute('aria-current')).toBe('page');
  expect(dalang.getWork).toHaveBeenCalledWith({ projectId: 'blog', taskId: 'gate' });
  expect(screen.getByRole('radio', { name: 'Agent' })).toHaveProperty('checked', true);
});
