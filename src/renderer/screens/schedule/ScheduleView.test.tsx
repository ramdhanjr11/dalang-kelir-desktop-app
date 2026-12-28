import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import type { Schedule } from '../../../shared/schedule';
import { App } from '../../app/App';
import { createBoard, createTask, installFakeDalang, project } from '../../test/fake-dalang';

const tasks = [
  createTask({ id: 'a', title: 'Sign-in', status: 'todo' }),
  createTask({ id: 'b', title: 'Colours', status: 'running', agent: 'Bima' }),
];
const missed: Schedule = {
  id: 's1',
  title: 'Check issues',
  plan: { kind: 'repeat', title: 'Check issues', description: '', days: [1], time: '08:00' },
  nextAt: new Date(2026, 0, 12, 8).toISOString(),
  waiting: { reason: 'missed', dueAt: new Date(2026, 0, 5, 8).toISOString() },
};

async function openSchedule(schedules: Schedule[] = [], shown = tasks) {
  const dalang = installFakeDalang({
    ...createBoard(shown),
    waitingSchedules: schedules.length,
  });
  dalang.getSchedules.mockResolvedValue({ ok: true, value: schedules });
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: /^Rules/ }));
  await userEvent.click(await screen.findByRole('radio', { name: 'Schedule' }));
  await screen.findByRole('heading', { name: 'All schedules' });
  return dalang;
}
const setField = (name: string, value: string) => {
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
};
const save = () => userEvent.click(screen.getByRole('button', { name: 'Add to schedule' }));

it('schedules a todo once, at a time that is still to come', async () => {
  const dalang = await openSchedule();
  setField('Date', '2020-01-01');
  await save();
  expect(screen.queryByText('Choose a time that is still to come.')).not.toBeNull();
  expect(dalang.addSchedule).not.toHaveBeenCalled();
  setField('Date', '2090-01-02');
  setField('Time', '10:30');
  await save();
  expect(dalang.addSchedule).toHaveBeenCalledWith({
    projectId: project.id,
    plan: { kind: 'once', taskId: 'a', at: new Date(2090, 0, 2, 10, 30).toISOString() },
  });
});

it('schedules a new task for every weekday', async () => {
  const dalang = await openSchedule();
  await userEvent.click(screen.getByRole('radio', { name: 'Repeat' }));
  await save();
  expect(screen.queryByText('Fill in every field first.')).not.toBeNull();
  await userEvent.type(screen.getByLabelText('Task to add every time'), 'Check issues');
  await save();
  const plan = { kind: 'repeat', title: 'Check issues', description: '', time: '09:00' };
  expect(dalang.addSchedule).toHaveBeenCalledWith({
    projectId: project.id,
    plan: { ...plan, days: [1, 2, 3, 4, 5] },
  });
});

it('schedules a todo after another task', async () => {
  const dalang = await openSchedule();
  await userEvent.click(screen.getByRole('radio', { name: 'After a task' }));
  await save();
  expect(dalang.addSchedule).toHaveBeenCalledWith({
    projectId: project.id,
    plan: { kind: 'after', taskId: 'a', afterTaskId: 'b' },
  });
});

it('asks what to do with a missed schedule', async () => {
  const dalang = await openSchedule([missed]);
  expect(screen.queryByText(/^Every Monday at 08:00\. Next: Monday/)).not.toBeNull();
  expect(screen.queryByText(/^The time passed while/)).not.toBeNull();
  const ref = { projectId: project.id, scheduleId: 's1' };
  await userEvent.click(screen.getByRole('button', { name: 'Start Check issues now' }));
  expect(dalang.approveSchedule).toHaveBeenCalledWith(ref);
  await userEvent.click(screen.getByRole('button', { name: 'Skip Check issues this time' }));
  expect(dalang.skipSchedule).toHaveBeenCalledWith(ref);
  await userEvent.click(
    screen.getByRole('button', { name: 'Remove Check issues from the schedule' }),
  );
  expect(dalang.removeSchedule).toHaveBeenCalledWith(ref);
});

it('says so when there is no todo to schedule', async () => {
  await openSchedule([], []);
  expect(screen.queryByText(/^There is no todo to schedule/)).not.toBeNull();
  await save();
  expect(screen.queryByText('Fill in every field first.')).not.toBeNull();
});
