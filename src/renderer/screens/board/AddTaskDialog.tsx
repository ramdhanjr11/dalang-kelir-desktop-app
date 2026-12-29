import { useState, type SyntheticEvent } from 'react';
import type { Priority } from '../../../shared/board';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import { Dialog } from '../../components/Dialog';
import { PrioritySelect } from '../../components/PrioritySelect';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import styles from '../../components/Form.module.css';
import { TaskWordFields } from './TaskWordFields';

/** What is already known about a new card. */
export interface TaskDraft {
  status: 'issue' | 'todo';
  title: string;
}

interface AddTaskDialogProps {
  projectId: string;
  draft?: TaskDraft | undefined;
  onClose: () => void;
}

export function AddTaskDialog({ projectId, draft, onClose }: AddTaskDialogProps) {
  const texts = useTexts();
  const showNote = useNote();
  const [words, setWords] = useState({ title: draft?.title ?? '', description: '' });
  const [status, setStatus] = useState(draft?.status ?? 'todo');
  const [priority, setPriority] = useState<Priority>('medium');
  const [error, setError] = useState('');

  const add = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!words.title.trim()) {
      setError(texts.board.taskTitleMissing);
      return;
    }
    const task = { projectId, ...words, status, priority };
    const result = await window.dalang.addTask(task);
    if (!result.ok) {
      setError(texts.refusals[result.reason]);
      return;
    }
    showNote(({ board }) => board.added(words.title.trim()));
    onClose();
  };

  return (
    <Dialog title={texts.board.addTask} onClose={onClose}>
      <form className={styles['form']} onSubmit={(event) => void add(event)}>
        <TaskWordFields
          words={words}
          error={error}
          onChange={(changed) => {
            setWords(changed);
            setError('');
          }}
        />
        <Segmented
          label={texts.board.kind}
          value={status}
          onChange={setStatus}
          options={[
            { value: 'issue', text: texts.board.statuses.issue },
            { value: 'todo', text: texts.board.statuses.todo },
          ]}
        />
        <PrioritySelect value={priority} onChange={setPriority} />
        <div className={styles['actions']}>
          <CloseButton>{texts.cancel}</CloseButton>
          <Button type="submit" variant="primary">
            {texts.board.addTask}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
