import type { TaskStatus } from '../../../shared/board';

/** The task status flow in docs/en/flows.md. Every other move is refused. */
const allowedMoves: Record<TaskStatus, readonly TaskStatus[]> = {
  issue: ['todo'],
  todo: ['running'],
  running: ['todo', 'needs_you', 'done'],
  needs_you: ['running', 'done'],
  done: [],
};

export function isMoveAllowed(from: TaskStatus, to: TaskStatus): boolean {
  return allowedMoves[from].includes(to);
}
