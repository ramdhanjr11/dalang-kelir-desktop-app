import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { ProjectUsage } from '../../../shared/usage';
import { App } from '../../app/App';
import { installFakeDalang } from '../../test/fake-dalang';

const days = (costs: number[]) =>
  costs.map((costUsd, index) => ({
    day: `2026-01-0${String(index + 1)}`,
    costUsd,
    finished: index,
  }));
const usage: ProjectUsage[] = [
  {
    projectId: 'store',
    name: 'Online store',
    dailyLimitUsd: 20,
    days: days([1, 2, 3]),
    before: { costUsd: 4, finished: 3 },
  },
  {
    projectId: 'blog',
    name: 'Blog',
    dailyLimitUsd: null,
    days: days([5, 0, 1]),
    before: { costUsd: 4, finished: 0 },
  },
];

async function openUsage() {
  const dalang = installFakeDalang();
  dalang.getUsage.mockResolvedValue({ ok: true, value: usage });
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Usage' }));
  await screen.findByRole('heading', { level: 1, name: 'Usage' });
  return dalang;
}
const tile = (name: string) => within(screen.getByRole('region', { name })).getAllByText(/./);
const textsOf = (name: string) => tile(name).map(({ textContent }) => textContent);

it('adds up all projects and compares them with the days before', async () => {
  const dalang = await openUsage();
  expect(dalang.getUsage).toHaveBeenCalledWith({ period: '14' });
  expect(textsOf('Cost')).toEqual(['Cost', '$12.00', '50% more than the 14 days before']);
  expect(textsOf('Tasks finished')).toEqual([
    'Tasks finished',
    '6',
    '100% more than the 14 days before',
  ]);
  expect(textsOf('Cost per task')[1]).toBe('$2.00');
});

it('shows the daily limit of the chosen project', async () => {
  await openUsage();
  expect(screen.queryByText(/^Daily limit/)).toBeNull();
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'Online store');
  expect(screen.queryByText('Daily limit $20.00')).not.toBeNull();
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'Blog');
  expect(screen.queryByText('This project has no daily limit.')).not.toBeNull();
});

it('reads the chart with the arrow keys', async () => {
  await openUsage();
  const bars = within(screen.getByRole('group', { name: 'Cost per day' }));
  bars.getByRole('button', { name: 'Today: $4.00' }).focus();
  await userEvent.keyboard('{ArrowLeft}');
  expect(document.activeElement?.getAttribute('aria-label')).toBe('2 Jan: $2.00');
  await userEvent.keyboard('{Home}{ArrowLeft}');
  expect(document.activeElement?.getAttribute('aria-label')).toBe('1 Jan: $6.00');
});

it('shows the same numbers as a table, and the projects by cost', async () => {
  await openUsage();
  await userEvent.click(screen.getByRole('button', { name: 'Show as table' }));
  expect(screen.queryByRole('group', { name: 'Cost per day' })).toBeNull();
  expect(screen.queryByRole('row', { name: 'Today $4.00 4' })).not.toBeNull();
  const names = screen.getAllByRole('rowheader').map(({ textContent }) => textContent);
  expect(names.slice(-2)).toEqual(['Online store', 'Blog']);
});

it('asks for another period', async () => {
  const dalang = await openUsage();
  await userEvent.click(screen.getByRole('radio', { name: '30 days' }));
  expect(dalang.getUsage).toHaveBeenLastCalledWith({ period: '30' });
});
