import type { ProjectSummary } from '../../../shared/project';
import { useNote } from '../../app/use-note';
import { useTexts } from '../../i18n/language';
import styles from './ProjectPicker.module.css';

interface ProjectRowProps {
  project: ProjectSummary;
  onOpen: () => void;
}

export function ProjectRow({ project, onOpen }: ProjectRowProps) {
  const texts = useTexts().project;
  const showNote = useNote();
  const { id, name, isPinned, needsYou, running, left } = project;

  const describe = () => {
    if (needsYou > 0) return texts.waiting(needsYou);
    if (running > 0) return texts.running(running);
    return left > 0 ? texts.left(left) : texts.nothing;
  };
  const togglePin = async () => {
    const result = await window.dalang.pinProject({ projectId: id, isPinned: !isPinned });
    if (!result.ok) showNote(({ refusals }) => refusals[result.reason]);
  };

  return (
    <div className={styles['row']}>
      <button type="button" className={styles['open']} onClick={onOpen}>
        <span className={styles['name']}>{name}</span>
        <span className={styles['state']}>{describe()}</span>
      </button>
      <button
        type="button"
        className={styles['pin']}
        aria-pressed={isPinned}
        aria-label={isPinned ? texts.unpin(name) : texts.pin(name)}
        onClick={() => void togglePin()}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6zM12 15v5" />
        </svg>
      </button>
    </div>
  );
}
