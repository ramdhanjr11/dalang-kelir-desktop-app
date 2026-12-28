import type { Task } from '../../../shared/board';
import { Button } from '../../components/Button';
import { PrioritySelect } from '../../components/PrioritySelect';
import { useTexts } from '../../i18n/language';
import styles from './TaskActions.module.css';
import { useTaskRequest, type TaskControlProps } from './use-task-request';

/** An agent that asked something goes on through the answer form. */
const canStart = ({ status, stop }: Task) =>
  status === 'todo' || (status === 'needs_you' && stop?.reason === 'failed');

interface TaskActionsProps extends TaskControlProps {
  /** Another task must be done first. */
  isBlocked: boolean;
}

export function TaskActions({ isBlocked, ...props }: TaskActionsProps) {
  const { projectId, task, onClose } = props;
  const texts = useTexts();
  const send = useTaskRequest(props);
  const ref = { projectId, taskId: task.id };
  const startText = task.stop?.reason === 'failed' ? texts.board.tryAgain : texts.board.goOn;

  const main = () => {
    if (task.status === 'issue') {
      return {
        text: texts.board.moveToTodo,
        run: () =>
          send(window.dalang.approveIssue(ref), ({ board }) => board.movedToTodo(task.title)),
      };
    }
    if (task.status === 'running') {
      return {
        text: texts.board.pause,
        run: () => send(window.dalang.pauseTask(ref), ({ board }) => board.paused(task.title)),
      };
    }
    if (!canStart(task) || isBlocked) return undefined;
    return {
      text: task.stop ? startText : texts.board.start,
      run: () => send(window.dalang.startTask(ref), ({ board }) => board.started(task.title)),
    };
  };
  const action = main();

  return (
    <>
      <PrioritySelect
        value={task.priority}
        onChange={(priority) => void send(window.dalang.setPriority({ ...ref, priority }))}
      />
      <div className={styles['actions']}>
        {action && (
          <Button variant="primary" onClick={() => void action.run()}>
            {action.text}
          </Button>
        )}
        <Button onClick={() => void send(window.dalang.reorderTask({ ...ref, direction: 'up' }))}>
          {texts.board.moveUp}
        </Button>
        <Button onClick={() => void send(window.dalang.reorderTask({ ...ref, direction: 'down' }))}>
          {texts.board.moveDown}
        </Button>
        <Button className={styles['close']} onClick={onClose}>
          {texts.close}
        </Button>
      </div>
    </>
  );
}
