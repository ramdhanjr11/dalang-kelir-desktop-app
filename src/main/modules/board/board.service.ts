import { randomUUID } from 'node:crypto';
import type { FinishedTask, Priority, Task, TaskSource, TaskStatus } from '../../../shared/board';
import type { TaskWords } from '../../../shared/edit-requests';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import { BoardState, type TaskRef } from './board-state';
import { createTaskEdits } from './task-edits';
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
  readFinished: (projectId: string) => FinishedTask[];
  /** Returns the id of the new task. */
  add: (projectId: string, task: NewTask) => string;
  /** Adds a task that has a fixed id, unless it was ever there. */
  addOnce: (projectId: string, taskId: string, task: NewTask) => boolean;
  get: (ref: TaskRef) => Task;
  /** Refuses a move that is not allowed now. Returns the current status. */
  checkMove: (ref: TaskRef, to: TaskStatus) => TaskStatus;
  move: (ref: TaskRef, to: TaskStatus) => void;
  /** Only while no agent works on it or waits for an answer. */
  edit: (ref: TaskRef, words: TaskWords) => void;
  setRemoved: (ref: TaskRef, isRemoved: boolean) => void;
  /** Also true for a task that is not there. */
  isRemoved: (ref: TaskRef) => boolean;
  /** Also finds a removed task. */
  findTitle: (ref: TaskRef) => string | undefined;
  setPriority: (ref: TaskRef, priority: Priority) => void;
  /** Trades places with the task above or below it in the same column. */
  reorder: (ref: TaskRef, direction: 'up' | 'down') => void;
}

function checkMove(state: BoardState, ref: TaskRef, to: TaskStatus): TaskStatus {
  const { status, isRemoved } = state.get(ref);
  if (isRemoved) throw new Refusal('not_found');
  if (!isMoveAllowed(status, to)) throw new Refusal('not_allowed');
  if (to === 'running' && state.isWaiting(ref)) throw new Refusal('waits_for_other');
  return status;
}

const createRecorder = (bus: EventBus) => (projectId: string, taskId: string, task: NewTask) => {
  bus.record({ type: 'task.added', version: 1, projectId, payload: { taskId, ...task } });
  return taskId;
};

export function createBoardService(bus: EventBus): BoardService {
  const state = new BoardState();
  bus.follow(state);
  const record = createRecorder(bus);

  return {
    ...createTaskEdits(bus, state),
    read: (projectId) => state.read(projectId),
    readFinished: (projectId) => state.readFinished(projectId),
    add: (projectId, task) => {
      if (task.waitsFor) state.get({ projectId, taskId: task.waitsFor });
      return record(projectId, randomUUID(), task);
    },
    addOnce: (projectId, taskId, task) => {
      if (state.find({ projectId, taskId })) return false;
      record(projectId, taskId, task);
      return true;
    },
    get: (ref) => state.get(ref),
    findTitle: (ref) => state.find(ref)?.title,
    checkMove: (ref, to) => checkMove(state, ref, to),
    move: (ref, to) => {
      const { projectId, taskId } = ref;
      const from = checkMove(state, ref, to);
      bus.record({ type: 'task.moved', version: 1, projectId, payload: { taskId, from, to } });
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
