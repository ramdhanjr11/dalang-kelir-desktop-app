import { randomUUID } from 'node:crypto';
import type { Priority, Task, TaskSource, TaskStatus } from '../../../shared/board';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import { BoardState, type TaskRef } from './board-state';
import { isMoveAllowed } from './task-moves';

export interface NewTask {
  title: string;
  description: string;
  status: 'issue' | 'todo';
  priority: Priority;
  source: TaskSource;
  waitsFor?: string;
}

export interface BoardService {
  read: (projectId: string) => { doneCount: number; tasks: Task[] };
  /** Returns the id of the new task. */
  add: (projectId: string, task: NewTask) => string;
  move: (ref: TaskRef, to: TaskStatus) => void;
  setPriority: (ref: TaskRef, priority: Priority) => void;
  /** Trades places with the task above or below it in the same column. */
  reorder: (ref: TaskRef, direction: 'up' | 'down') => void;
}

export function createBoardService(bus: EventBus): BoardService {
  const state = new BoardState();
  bus.follow(state.apply);

  return {
    read: (projectId) => state.read(projectId),
    add: (projectId, task) => {
      if (task.waitsFor) state.get({ projectId, taskId: task.waitsFor });
      const taskId = randomUUID();
      const payload = { taskId, ...task };
      bus.record({ type: 'task.added', version: 1, projectId, payload });
      return taskId;
    },
    move: ({ projectId, taskId }, to) => {
      const { status: from } = state.get({ projectId, taskId });
      if (!isMoveAllowed(from, to)) throw new Refusal('not_allowed');
      if (to === 'running' && state.isWaiting({ projectId, taskId })) {
        throw new Refusal('waits_for_other');
      }
      bus.record({ type: 'task.moved', version: 1, projectId, payload: { taskId, from, to } });
    },
    setPriority: ({ projectId, taskId }, priority) => {
      state.get({ projectId, taskId });
      const payload = { taskId, priority };
      bus.record({ type: 'task.prioritized', version: 1, projectId, payload });
    },
    reorder: (ref, direction) => {
      const task = state.get(ref);
      const other = state.findNeighbour(ref, direction);
      if (!other) return;
      const event = { type: 'task.placed', version: 1, projectId: ref.projectId } as const;
      bus.record(
        { ...event, payload: { taskId: task.id, position: other.position } },
        { ...event, payload: { taskId: other.id, position: task.position } },
      );
    },
  };
}
