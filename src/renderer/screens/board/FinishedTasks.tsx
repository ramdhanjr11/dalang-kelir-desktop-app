import { useCallback, useState } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { LoadMessage } from '../../components/LoadMessage';
import { useLanguage, useTexts } from '../../i18n/language';
import styles from './FinishedTasks.module.css';

interface FinishedTasksProps {
  projectId: string;
  onOpen: (taskId: string) => void;
}

function List({ projectId, onOpen }: FinishedTasksProps) {
  const { language } = useLanguage();
  const { inProject } = useTexts().addition;
  const load = useCallback(() => window.dalang.getFinished({ projectId }), [projectId]);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const format = new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : language, {
    dateStyle: 'medium',
  });
  return (
    <ul className={styles['list']}>
      {state.value.map(({ id, title, agent, finishedAt, isAdded }) => (
        <li key={id}>
          <button
            type="button"
            className={styles['task']}
            onClick={() => {
              onOpen(id);
            }}
          >
            <span className={styles['name']}>{title}</span>
            <span className={styles['detail']}>
              {[agent, format.format(new Date(finishedAt)), isAdded && inProject]
                .filter(Boolean)
                .join(', ')}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Below the columns and folded, because the Board is about what is still to be done. */
export function FinishedTasks({ count, ...rest }: FinishedTasksProps & { count: number }) {
  const texts = useTexts().board;
  const [isOpen, setIsOpen] = useState(false);
  if (count === 0) return null;
  return (
    <GlassPanel className={styles['panel']}>
      <Button
        className={styles['toggle']}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen(!isOpen);
        }}
      >
        {isOpen ? texts.hideFinished : texts.showFinished(count)}
      </Button>
      {isOpen && <List {...rest} />}
    </GlassPanel>
  );
}
