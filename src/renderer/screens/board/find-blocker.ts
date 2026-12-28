import type { Board, Task } from '../../../shared/board';

/** Finds the unfinished task that must be done before this one. */
export function findBlocker(board: Board, task: Task): Task | undefined {
  return board.tasks.find(({ id, status }) => id === task.waitsFor && status !== 'done');
}
