import { useState, type SyntheticEvent } from 'react';
import type { Priority } from '../../../shared/board';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import { Dialog } from '../../components/Dialog';
import { PrioritySelect } from '../../components/PrioritySelect';
import { Segmented } from '../../components/Segmented';
import { TextArea } from '../../components/TextArea';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from '../../components/Form.module.css';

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
  const [title, setTitle] = useState(draft?.title ?? '');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(draft?.status ?? 'todo');
  const [priority, setPriority] = useState<Priority>('medium');
  const [error, setError] = useState('');

  const add = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError(texts.board.taskTitleMissing);
      return;
    }
    const task = { projectId, title, description, status, priority };
    const result = await window.dalang.addTask(task);
    if (!result.ok) {
      setError(texts.refusals[result.reason]);
      return;
    }
    showNote(({ board }) => board.added(title.trim()));
    onClose();
  };

  return (
    <Dialog title={texts.board.addTask} onClose={onClose}>
      <form className={styles['form']} onSubmit={(event) => void add(event)}>
        <TextField
          label={texts.board.taskTitle}
          value={title}
          maxLength={200}
          error={error}
          onChange={(event) => {
            setTitle(event.target.value);
            setError('');
          }}
        />
        <TextArea
          rows={4}
          hint=""
          label={texts.board.description}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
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
