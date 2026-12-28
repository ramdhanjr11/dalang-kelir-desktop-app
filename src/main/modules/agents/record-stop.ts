import type { AgentStop } from '../../../shared/agent';
import type { TaskRef } from '../board';
import type { RunDependencies } from './agent-run';

const nextStatus = {
  finished: 'done',
  paused: 'todo',
  interrupted: 'todo',
  asked: 'needs_you',
  failed: 'needs_you',
} as const;

/** Saves how an agent stopped and puts its task in the column that fits. */
export function recordStop(
  { bus, board }: Pick<RunDependencies, 'bus' | 'board'>,
  ref: TaskRef,
  stop: AgentStop,
): void {
  const { projectId, taskId } = ref;
  bus.record({ type: 'agent.stopped', version: 1, projectId, payload: { taskId, stop } });
  board.move(ref, nextStatus[stop.reason]);
}
