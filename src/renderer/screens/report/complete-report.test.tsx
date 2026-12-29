import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { ReportGroup } from '../../../shared/report';
import { App } from '../../app/App';
import { en } from '../../i18n/en';
import { id } from '../../i18n/id';
import { installFakeDalang, project } from '../../test/fake-dalang';
import { writeReport } from './write-report';

const simple: ReportGroup = {
  projectId: project.id,
  name: project.name,
  lines: [
    { id: '1', status: 'done', text: 'Sign-in' },
    { id: '2', status: 'done', text: 'Called the shop' },
  ],
};
const points = {
  done: [{ title: 'Sign-in', text: 'People can sign in (#84, PR #85).' }],
  inProgress: [],
  next: [{ title: 'Cart', text: 'Repair the empty cart.' }],
};
const complete: ReportGroup = { ...simple, written: { points, laterIds: ['2'] } };
const reportOf = (group: ReportGroup, day = '2026-12-29') => ({
  day,
  firstDay: day,
  leftOut: 0,
  groups: [group],
});
const text =
  'Done\n* Sign-in: People can sign in (#84, PR #85).\n\nNext\n* Cart: Repair the empty cart.';

async function openReport(group: ReportGroup) {
  const dalang = installFakeDalang();
  dalang.getReport.mockImplementation(({ day }) =>
    Promise.resolve({ ok: true, value: reportOf(group, day) }),
  );
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Report' }));
  await screen.findByRole('heading', { level: 1, name: 'Daily report' });
  return dalang;
}
const field = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: `Report of ${project.name}` });

it('names a single project in the title and leaves out empty parts', () => {
  const written = writeReport(reportOf(complete), { all: en, language: 'en' });
  const title = `Daily report, 29 December 2026: ${project.name}`;
  expect(written).toBe(`${title}\n\n${text}\n- Done: Called the shop`);
  const indonesian = writeReport(reportOf(complete), { all: id, language: 'id' });
  expect(indonesian).toContain('Selesai\n* Sign-in');
  expect(indonesian).toContain('Berikutnya\n* Cart');
});

it('lets Dalang write only when asked', async () => {
  const dalang = await openReport(simple);
  expect(dalang.writeReport).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Write with Dalang' }));
  const ref = { projectId: project.id, language: 'en' };
  expect(dalang.writeReport).toHaveBeenCalledWith(expect.objectContaining(ref));
  expect(await screen.findByText(/^The report is written/)).not.toBeNull();
});

it('keeps the simple list and offers the sign-in when Claude is signed out', async () => {
  const dalang = await openReport(simple);
  dalang.writeReport.mockResolvedValue({ ok: true, value: { failure: 'signed_out' } });
  await userEvent.click(screen.getByRole('button', { name: 'Write with Dalang' }));
  expect(await screen.findByRole('button', { name: 'Sign in to Claude' })).not.toBeNull();
  expect(screen.queryByText('Called the shop')).not.toBeNull();
});

it('saves and copies what the user changes', async () => {
  const dalang = await openReport(complete);
  expect(field().value).toBe(text);
  expect(screen.queryByText('Called the shop')).not.toBeNull();
  await userEvent.type(field(), ' Today.');
  await userEvent.click(screen.getByRole('button', { name: 'Copy report' }));
  const saved = expect.objectContaining({
    projectId: project.id,
    text: `${text} Today.`,
  }) as unknown;
  expect(dalang.editReport).toHaveBeenCalledWith(saved);
  expect(dalang.copyText.mock.lastCall?.[0].text).toContain('empty cart. Today.');
});

it('goes back to the simple list and can undo it', async () => {
  const dalang = await openReport(complete);
  await userEvent.click(screen.getByRole('button', { name: 'Back to the simple list' }));
  expect(dalang.editReport).toHaveBeenLastCalledWith(expect.objectContaining({ text: '' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
  expect(dalang.editReport).toHaveBeenLastCalledWith(expect.objectContaining({ text }));
});

it('brings back the earlier text after writing again', async () => {
  const dalang = await openReport(complete);
  await userEvent.click(screen.getByRole('button', { name: 'Write again' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
  await waitFor(() => {
    expect(dalang.editReport).toHaveBeenLastCalledWith(expect.objectContaining({ text }));
  });
});
