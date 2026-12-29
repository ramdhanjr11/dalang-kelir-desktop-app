import type { Board, Task } from '../../../shared/board';

/** The task that must be done before this one. Finished tasks are no longer on the board. */
export function findBlocker(board: Board, task: Task): Task | undefined {
  return board.tasks.find(({ id }) => id === task.waitsFor);
}
