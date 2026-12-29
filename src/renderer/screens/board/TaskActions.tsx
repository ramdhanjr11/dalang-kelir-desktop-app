import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import { PrioritySelect } from '../../components/PrioritySelect';
import { useTexts } from '../../i18n/language';
import styles from './TaskActions.module.css';
import { useMainAction } from './use-main-action';
import { useTaskRequest, type TaskControlProps } from './use-task-request';

interface TaskActionsProps extends TaskControlProps {
  /** Another task must be done first. */
  isBlocked: boolean;
  onOpenWork: () => void;
}

export function TaskActions({ isBlocked, onOpenWork, ...props }: TaskActionsProps) {
  const { projectId, task } = props;
  const texts = useTexts();
  const send = useTaskRequest(props);
  const action = useMainAction(props);
  const ref = { projectId, taskId: task.id };
  const canRun = action && !(isBlocked && task.status !== 'issue');

  return (
    <>
      <PrioritySelect
        value={task.priority}
        onChange={(priority) => void send(window.dalang.setPriority({ ...ref, priority }))}
      />
      <div className={styles['actions']}>
        {canRun && (
          <Button variant="primary" onClick={() => void action.run()}>
            {action.text}
          </Button>
        )}
        {task.agent && <Button onClick={onOpenWork}>{texts.work.open}</Button>}
        <Button onClick={() => void send(window.dalang.reorderTask({ ...ref, direction: 'up' }))}>
          {texts.board.moveUp}
        </Button>
        <Button onClick={() => void send(window.dalang.reorderTask({ ...ref, direction: 'down' }))}>
          {texts.board.moveDown}
        </Button>
        <CloseButton className={styles['close']}>{texts.close}</CloseButton>
      </div>
    </>
  );
}
