import { useId, type ReactNode } from 'react';
import type { Task } from '../../../shared/board';
import { GlassPanel } from '../../components/GlassPanel';
import { joinClasses } from '../../components/join-classes';
import { TaskCard } from '../../components/TaskCard';
import { useTexts } from '../../i18n/language';
import styles from './BoardColumn.module.css';

type ColumnStatus = 'issue' | 'todo' | 'running';

const iconPaths: Record<ColumnStatus, string> = {
  issue: 'M12 8v5M12 16.5v.01M12 3l9.5 17h-19z',
  todo: 'M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M4 20l1.5 1.5L8 19M12 6h8M12 13h8M12 20h8',
  running: 'M7 4v16l13-8z',
};

interface BoardColumnProps {
  status: ColumnStatus;
  tasks: Task[];
  countText: string;
  emptyText: string;
  titleOfBlocker: (task: Task) => string | undefined;
  onOpen: (task: Task) => void;
  /** Controls between the heading and the cards. */
  children?: ReactNode;
}

export function BoardColumn(props: BoardColumnProps) {
  const { status, tasks, countText, emptyText, titleOfBlocker, onOpen, children } = props;
  const texts = useTexts().board;
  const headingId = useId();
  return (
    <GlassPanel className={styles['column']} aria-labelledby={headingId}>
      <div className={styles['heading']}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={joinClasses(styles['icon'], styles[status])}
        >
          <path d={iconPaths[status]} />
        </svg>
        <h2 id={headingId}>{texts.statuses[status]}</h2>
        <span className={styles['count']}>{countText}</span>
      </div>
      {children}
      {tasks.length === 0 ? (
        <p className={styles['empty']}>{emptyText}</p>
      ) : (
        <ul className={styles['cards']}>
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskCard
                task={task}
                waitsForTitle={titleOfBlocker(task)}
                onOpen={() => {
                  onOpen(task);
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </GlassPanel>
  );
}
