import type { RefusalReason, Result } from '../../../shared/api';
import type { Task } from '../../../shared/board';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { PrioritySelect } from '../../components/PrioritySelect';
import { useTexts } from '../../i18n/language';
import styles from './TaskActions.module.css';

interface TaskActionsProps {
  projectId: string;
  task: Task;
  onRefused: (reason: RefusalReason | undefined) => void;
  onClose: () => void;
}

export function TaskActions({ projectId, task, onRefused, onClose }: TaskActionsProps) {
  const texts = useTexts();
  const showNote = useNote();
  const ref = { projectId, taskId: task.id };

  const run = async (request: Promise<Result<null>>): Promise<boolean> => {
    const result = await request;
    onRefused(result.ok ? undefined : result.reason);
    return result.ok;
  };

  const approve = async () => {
    if (!(await run(window.dalang.approveIssue(ref)))) return;
    showNote(({ board }) => board.movedToTodo(task.title));
    onClose();
  };

  return (
    <>
      <PrioritySelect
        value={task.priority}
        onChange={(priority) => void run(window.dalang.setPriority({ ...ref, priority }))}
      />
      <div className={styles['actions']}>
        {task.status === 'issue' && (
          <Button variant="primary" onClick={() => void approve()}>
            {texts.board.moveToTodo}
          </Button>
        )}
        <Button onClick={() => void run(window.dalang.reorderTask({ ...ref, direction: 'up' }))}>
          {texts.board.moveUp}
        </Button>
        <Button onClick={() => void run(window.dalang.reorderTask({ ...ref, direction: 'down' }))}>
          {texts.board.moveDown}
        </Button>
        <Button className={styles['close']} onClick={onClose}>
          {texts.close}
        </Button>
      </div>
    </>
  );
}
