import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './TaskActions.module.css';
import type { TaskControlProps } from './use-task-request';

interface EditActionsProps extends TaskControlProps {
  onEdit: () => void;
}

/** Changes or removes a task that nobody works on. Removing can be undone from the note. */
export function EditActions({ projectId, task, onRefused, onClose, onEdit }: EditActionsProps) {
  const texts = useTexts().board;
  const showNote = useNote();
  const ref = { projectId, taskId: task.id };
  if (task.status !== 'issue' && task.status !== 'todo') return null;

  const undo = async () => {
    const result = await window.dalang.restoreTask(ref);
    if (!result.ok) showNote(({ refusals }) => refusals[result.reason], { kind: 'problem' });
  };
  const remove = async () => {
    const result = await window.dalang.removeTask(ref);
    if (!result.ok) {
      onRefused(result.reason);
      return;
    }
    showNote(({ board }) => board.removed(task.title), { onUndo: () => void undo() });
    onClose();
  };
  return (
    <div className={styles['actions']}>
      <Button onClick={onEdit}>{texts.edit}</Button>
      <Button variant="danger" onClick={() => void remove()}>
        {texts.remove}
      </Button>
    </div>
  );
}
