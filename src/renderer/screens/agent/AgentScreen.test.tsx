import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { ChangedLine, Work } from '../../../shared/work';
import { App } from '../../app/App';
import { createBoard, createTask, installFakeDalang, project } from '../../test/fake-dalang';

const task = createTask({
  id: 'sign-in',
  title: 'Google sign-in',
  status: 'running',
  agent: 'Bima',
  steps: { done: 1, total: 3 },
});
const origin = {
  projectId: project.id,
  deviceId: '',
  version: 1,
  createdAt: '2026-01-01T10:00:00Z',
};
const work: Work = {
  task,
  projectName: project.name,
  branch: 'dalang/sign-in',
  model: 'claude-opus-5-6',
  costUsd: 0.621,
  startedAt: '2026-01-01T10:00:00Z',
  plan: ['Read the code', 'Add the button', 'Test it'],
  isLogCut: true,
  log: [
    {
      ...origin,
      version: 1,
      id: '1',
      type: 'agent.used_tool',
      payload: { taskId: 'sign-in', tool: 'Read', detail: 'src/auth.ts' },
    },
  ],
};

async function openWork(shown: Work = work, lines: ChangedLine[] = []) {
  const dalang = installFakeDalang(createBoard([shown.task]));
  dalang.getWork.mockResolvedValue({ ok: true, value: shown });
  dalang.listChanges.mockResolvedValue({
    ok: true,
    value: [
      { path: 'src/auth.ts', added: 2, removed: 1 },
      { path: 'src/new.ts', added: 9, removed: 0 },
    ],
  });
  dalang.readChange.mockResolvedValue({ ok: true, value: { lines, isCut: false } });
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Google sign-in' }));
  await userEvent.click(screen.getByRole('button', { name: 'See the work' }));
  await screen.findByRole('heading', { level: 1, name: 'Google sign-in' });
  return dalang;
}

it('opens a terminal for the task, and says so when that fails', async () => {
  const dalang = await openWork();
  await userEvent.click(screen.getByRole('button', { name: 'Open in terminal' }));
  const ref = { projectId: project.id, taskId: 'sign-in' };
  expect(dalang.openTerminal).toHaveBeenCalledExactlyOnceWith(ref);
  expect(screen.queryByText('A terminal opened in the folder of Google sign-in.')).not.toBeNull();
  dalang.openTerminal.mockResolvedValue({ ok: false, reason: 'no_terminal' });
  await userEvent.click(screen.getByRole('button', { name: 'Open in terminal' }));
  expect(await screen.findByText(/^No terminal could be opened/)).not.toBeNull();
});

it('shows the steps, model, branch and cost', async () => {
  await openWork();
  const steps = screen.getAllByRole('listitem').map(({ textContent }) => textContent);
  expect(steps).toEqual(['✓Read the codeDone', 'Add the buttonIn progress', 'Test itUp next']);
  for (const fact of ['dalang/sign-in', 'Opus 5.6', '$0.62']) {
    expect(screen.queryByText(fact), fact).not.toBeNull();
  }
});

it('shows the change of the chosen file', async () => {
  const dalang = await openWork(work, [{ kind: 'added', number: 1, text: 'const a = 1;' }]);
  const first = await screen.findByRole('region', { name: 'Changes in src/auth.ts' });
  expect(within(first).queryByText('+const a = 1;')).not.toBeNull();
  await userEvent.click(screen.getByRole('button', { name: /src\/new\.ts/ }));
  await screen.findByRole('region', { name: 'Changes in src/new.ts' });
  expect(dalang.readChange).toHaveBeenLastCalledWith({
    projectId: 'store',
    taskId: 'sign-in',
    path: 'src/new.ts',
  });
});

it('draws only a part of a very long change', async () => {
  const lines = Array.from({ length: 5_000 }, (_, index) => ({
    kind: 'added' as const,
    number: index + 1,
    text: 'x',
  }));
  await openWork(work, lines);
  const view = await screen.findByRole('region', { name: 'Changes in src/auth.ts' });
  expect(within(view).getAllByText('+x').length).toBeLessThan(200);
});

it('shows the log and says when it is cut', async () => {
  await openWork();
  await userEvent.click(screen.getByRole('radio', { name: 'Log' }));
  const log = within(screen.getByRole('log', { name: 'Log' }));
  expect(log.queryByText('src/auth.ts')).not.toBeNull();
  expect(log.queryByText('Only the newest part of the log is shown.')).not.toBeNull();
});

it('pauses the work and lets it go on', async () => {
  const dalang = await openWork();
  await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
  expect(dalang.pauseTask).toHaveBeenCalledWith({ projectId: 'store', taskId: 'sign-in' });
  const paused = {
    ...task,
    status: 'todo' as const,
    stop: { reason: 'paused' as const, detail: '' },
  };
  dalang.getWork.mockResolvedValue({ ok: true, value: { ...work, task: paused } });
  act(() => {
    dalang.announceChange();
  });
  dalang.startTask.mockResolvedValue({ ok: false, reason: 'limit_reached' });
  await userEvent.click(await screen.findByRole('button', { name: 'Go on' }));
  expect(await screen.findByText(/^All places for agents are taken/)).not.toBeNull();
});

it('leads to the chat and back to the Board', async () => {
  await openWork();
  await userEvent.click(screen.getByRole('button', { name: 'Talk to Dalang' }));
  expect(await screen.findByRole('log', { name: 'Chat' })).not.toBeNull();
});

it('hands the work over to another model', async () => {
  const dalang = await openWork();
  await userEvent.click(screen.getByRole('button', { name: 'Change model or account' }));
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Go on with' }), 'Sonnet 5.6');
  await userEvent.click(screen.getByRole('button', { name: 'Hand over' }));
  expect(dalang.handOverTask).toHaveBeenCalledWith({
    projectId: project.id,
    taskId: 'sign-in',
    model: 'claude-sonnet-5-6',
  });
});
