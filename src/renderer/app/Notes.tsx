import { StatusNote } from '../components/StatusNote';
import { useTexts } from '../i18n/language';
import { useGlide } from '../motion/use-glide';
import styles from './Notes.module.css';
import type { ShownNote } from './use-notes';

interface NotesProps {
  notes: ShownNote[];
  onClose: (id: number) => void;
  onOpen: (projectId: string, taskId: string) => void;
}

/** Stays on the page while empty, so screen readers announce every new note. */
export function Notes({ notes, onClose, onOpen }: NotesProps) {
  const texts = useTexts();
  const ref = useGlide();
  return (
    <div ref={ref} className={styles['notes']} aria-live="polite">
      {notes.map(({ id, note, kind = 'done', task, onUndo }) => (
        <div key={id} data-glide={id}>
          <StatusNote
            kind={kind}
            text={note(texts)}
            onUndo={
              onUndo &&
              (() => {
                onClose(id);
                onUndo();
              })
            }
            onOpen={
              task &&
              (() => {
                onClose(id);
                onOpen(task.projectId, task.taskId);
              })
            }
            onClose={() => {
              onClose(id);
            }}
          />
        </div>
      ))}
    </div>
  );
}
