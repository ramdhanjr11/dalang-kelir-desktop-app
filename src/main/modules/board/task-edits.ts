import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import type { BoardState, TaskRef } from './board-state';
import type { BoardService } from './board.service';

/** Nobody works on it, so its words can change and it can go. */
function checkIdle(state: BoardState, ref: TaskRef): void {
  const { status } = state.get(ref);
  if (status !== 'issue' && status !== 'todo') throw new Refusal('not_allowed');
}

export function createTaskEdits(
  bus: EventBus,
  state: BoardState,
): Pick<BoardService, 'edit' | 'setPriority' | 'setRemoved' | 'isRemoved'> {
  return {
    edit: (ref, words) => {
      checkIdle(state, ref);
      if (state.get(ref).isRemoved) throw new Refusal('not_found');
      const { projectId, taskId } = ref;
      bus.record({ type: 'task.edited', version: 1, projectId, payload: { taskId, ...words } });
    },
    setRemoved: (ref, isRemoved) => {
      checkIdle(state, ref);
      const { projectId, taskId } = ref;
      const type = isRemoved ? 'task.removed' : 'task.restored';
      bus.record({ type, version: 1, projectId, payload: { taskId } });
    },
    setPriority: ({ projectId, taskId }, priority) => {
      state.get({ projectId, taskId });
      const payload = { taskId, priority };
      bus.record({ type: 'task.prioritized', version: 1, projectId, payload });
    },
    isRemoved: (ref) => state.find(ref)?.isRemoved ?? !state.find(ref),
  };
}
