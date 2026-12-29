import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { dayOf, moveDay } from '../../../shared/day';
import type { Report } from '../../../shared/report';
import { App } from '../../app/App';
import { id } from '../../i18n/id';
import { installFakeDalang, project } from '../../test/fake-dalang';
import { writeReport } from './write-report';

const today = dayOf(new Date());
const report: Report = {
  day: '2026-12-28',
  firstDay: '2026-12-01',
  leftOut: 0,
  groups: [
    {
      projectId: project.id,
      name: project.name,
      lines: [
        {
          id: '1',
          status: 'done',
          text: 'New checkout page',
          explanation: {
            kind: 'text',
            lines: ['Built the page for paying.', 'Paying by card works.'],
          },
        },
        {
          id: '2',
          status: 'running',
          text: 'Google sign-in',
          steps: { done: 3, total: 5 },
          explanation: { kind: 'progress', finished: 'Read the code', current: 'Add the button' },
        },
      ],
    },
    { projectId: 'other', lines: [{ id: '3', status: 'done', text: 'Paid the bills' }] },
  ],
};

async function openReport(change: Partial<Report> = {}) {
  const dalang = installFakeDalang();
  dalang.getReport.mockImplementation(({ day }) =>
    Promise.resolve({ ok: true, value: { ...report, ...change, day } }),
  );
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Report' }));
  await screen.findByRole('heading', { level: 1, name: 'Daily report' });
  return dalang;
}

it('writes the report as plain text in the chosen language', () => {
  expect(writeReport(report, { all: id, language: 'id' })).toBe(
    [
      'Laporan harian, 28 Desember 2026',
      'Online store\n- Selesai: New checkout page\n  Built the page for paying.\n  Paying by card works.\n- Berjalan: Google sign-in, 3 dari 5 langkah\n  Sudah: Read the code\n  Sekarang: Add the button',
      'Pekerjaan lain\n- Selesai: Paid the bills',
    ].join('\n\n'),
  );
});

it('copies the report only when asked', async () => {
  const dalang = await openReport();
  expect(dalang.copyText).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Copy report' }));
  const text = dalang.copyText.mock.lastCall?.[0].text;
  expect(text).toContain('- In progress: Google sign-in, 3 of 5 steps');
  expect(await screen.findByText(/^The report is copied/)).not.toBeNull();
});

it('leaves a line out and shows it again', async () => {
  const dalang = await openReport({ leftOut: 2 });
  await userEvent.click(screen.getByRole('button', { name: 'Leave out Google sign-in' }));
  const line = { projectId: project.id, day: today, lineId: '2' };
  expect(dalang.leaveOutOfReport).toHaveBeenCalledWith(line);
  await userEvent.click(screen.getByRole('button', { name: 'Show the 2 lines left out' }));
  expect(dalang.restoreReport).toHaveBeenCalledWith({ day: today });
});

it('adds own work to a project', async () => {
  const dalang = await openReport();
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Project' }), project.name);
  const field = screen.getByRole('textbox', { name: 'Something you did yourself' });
  await userEvent.type(field, 'Called the shop{Enter}');
  const work = { projectId: project.id, day: today, text: 'Called the shop' };
  expect(dalang.addReportWork).toHaveBeenCalledWith(work);
  expect((field as HTMLInputElement).value).toBe('');
});

it('opens earlier days, from the first one until today', async () => {
  const dalang = await openReport({ firstDay: moveDay(today, -1) });
  const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
  expect(button('Next day').disabled).toBe(true);
  await userEvent.click(button('Previous day'));
  expect(dalang.getReport).toHaveBeenLastCalledWith({ day: moveDay(today, -1), language: 'en' });
  expect(button('Previous day').disabled).toBe(true);
  expect(button('Next day').disabled).toBe(false);
});

it('goes back to a project from its tab', async () => {
  await openReport();
  await userEvent.click(screen.getByRole('button', { name: project.name }));
  expect(await screen.findByRole('heading', { level: 1, name: project.name })).not.toBeNull();
});
