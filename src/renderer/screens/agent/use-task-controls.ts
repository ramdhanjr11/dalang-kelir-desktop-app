import type { RefusalReason } from '../../../shared/api';
import type { Task } from '../../../shared/board';
import { useNote } from '../../app/use-note';
import { useMainAction } from '../board/use-main-action';

/** Answering a task and starting or pausing it, with problems shown as a note. */
export function useTaskControls(projectId: string, task: Task) {
  const showNote = useNote();
  const controls = {
    projectId,
    task,
    onClose: () => undefined,
    onRefused: (reason?: RefusalReason) => {
      if (reason) showNote(({ refusals }) => refusals[reason]);
    },
  };
  return { controls, action: useMainAction(controls) };
}
