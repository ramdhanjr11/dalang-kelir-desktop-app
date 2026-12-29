import type { NewEvent } from '../../../../shared/events';
import type { AgentStop } from '../../../../shared/agent';
import type { TaskRef } from '../../board';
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

type WithoutOrigin<Event> = Event extends unknown ? Omit<Event, 'version' | 'projectId'> : never;

/** What happens to an agent, before it is known in which project. */
export type AgentRecord = WithoutOrigin<Extract<NewEvent, { type: `agent.${string}` }>>;
