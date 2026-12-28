import { expect, it } from 'vitest';
import { taskStatusSchema } from '../../../shared/board';
import { isMoveAllowed } from './task-moves';

it('allows only the moves in the task status flow', () => {
  const statuses = taskStatusSchema.options;
  const allowed = statuses.flatMap((from) =>
    statuses.filter((to) => isMoveAllowed(from, to)).map((to) => `${from} > ${to}`),
  );
  expect(allowed).toEqual([
    'issue > todo',
    'todo > running',
    'running > todo',
    'running > needs_you',
    'running > done',
    'needs_you > running',
    'needs_you > done',
  ]);
});
