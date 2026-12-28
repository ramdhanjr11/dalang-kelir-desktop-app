import type { Task } from '../../../shared/board';
import { useTexts } from '../../i18n/language';
import { useTaskRequest, type TaskControlProps } from './use-task-request';

/** An agent that asked something goes on through the answer form. */
const canStart = ({ status, stop }: Task) =>
  status === 'todo' || (status === 'needs_you' && stop?.reason === 'failed');

/** The one thing that moves a task forward now, if there is one. */
export function useMainAction(props: TaskControlProps) {
  const { projectId, task } = props;
  const texts = useTexts().board;
  const send = useTaskRequest(props);
  const ref = { projectId, taskId: task.id };

  if (task.status === 'issue') {
    return {
      text: texts.moveToTodo,
      run: () =>
        send(window.dalang.approveIssue(ref), ({ board }) => board.movedToTodo(task.title)),
    };
  }
  if (task.status === 'running') {
    return {
      text: texts.pause,
      run: () => send(window.dalang.pauseTask(ref), ({ board }) => board.paused(task.title)),
    };
  }
  if (!canStart(task)) return undefined;
  const goOnText = task.stop?.reason === 'failed' ? texts.tryAgain : texts.goOn;
  return {
    text: task.stop ? goOnText : texts.start,
    run: () => send(window.dalang.startTask(ref), ({ board }) => board.started(task.title)),
  };
}
