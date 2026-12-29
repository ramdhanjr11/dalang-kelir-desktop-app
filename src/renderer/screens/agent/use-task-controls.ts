import type { RefusalReason } from '../../../shared/api';
import type { Task } from '../../../shared/board';
import { useReport } from '../../app/use-note';
import { useMainAction } from '../board/use-main-action';

/** Answering a task and starting or pausing it, with problems shown as a note. */
export function useTaskControls(projectId: string, task: Task) {
  const report = useReport();
  const controls = {
    projectId,
    task,
    onClose: () => undefined,
    onRefused: (reason?: RefusalReason) => {
      if (reason) report({ ok: false, reason });
    },
  };
  const openTerminal = async () => {
    const result = await window.dalang.openTerminal({ projectId, taskId: task.id });
    report(result, ({ work }) => work.terminalOpened(task.title));
  };
  return { controls, action: useMainAction(controls), openTerminal };
}
