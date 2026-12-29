import { useState, type SyntheticEvent } from 'react';
import type { Task } from '../../../shared/board';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import { Dialog } from '../../components/Dialog';
import styles from '../../components/Form.module.css';
import { useTexts } from '../../i18n/language';
import { TaskWordFields } from './TaskWordFields';

interface EditTaskDialogProps {
  projectId: string;
  task: Task;
  onClose: () => void;
}

export function EditTaskDialog({ projectId, task, onClose }: EditTaskDialogProps) {
  const texts = useTexts();
  const showNote = useNote();
  const [words, setWords] = useState({ title: task.title, description: task.description });
  const [error, setError] = useState('');
  const save = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!words.title.trim()) {
      setError(texts.board.taskTitleMissing);
      return;
    }
    const result = await window.dalang.editTask({ projectId, taskId: task.id, ...words });
    if (!result.ok) {
      setError(texts.refusals[result.reason]);
      return;
    }
    showNote(({ board }) => board.edited(words.title.trim()));
    onClose();
  };
  return (
    <Dialog title={texts.board.editTask} onClose={onClose}>
      <form className={styles['form']} onSubmit={(event) => void save(event)}>
        <TaskWordFields
          words={words}
          error={error}
          onChange={(changed) => {
            setWords(changed);
            setError('');
          }}
        />
        <div className={styles['actions']}>
          <CloseButton>{texts.cancel}</CloseButton>
          <Button type="submit" variant="primary">
            {texts.save}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
