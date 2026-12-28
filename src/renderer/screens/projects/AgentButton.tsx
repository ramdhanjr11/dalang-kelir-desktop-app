import type { ActiveTask } from '../../../shared/project';
import { joinClasses } from '../../components/join-classes';
import { useTexts } from '../../i18n/language';
import styles from './ProjectList.module.css';

interface AgentButtonProps {
  task: ActiveTask;
  onOpen: () => void;
}

export function AgentButton({ task, onOpen }: AgentButtonProps) {
  const { board } = useTexts();
  const { agent, title, needsYou, steps } = task;
  const state = steps && !needsYou ? board.steps(steps.done, steps.total) : undefined;
  return (
    <button type="button" className={styles['agent']} onClick={onOpen}>
      <span
        aria-hidden="true"
        className={joinClasses(styles['dot'], needsYou ? styles['asking'] : undefined)}
      />
      <span className={styles['words']}>
        <span className={styles['who']}>{agent}</span>
        <span>, {state ?? (needsYou ? board.statuses.needs_you : board.statuses.running)}</span>
        <span className={styles['task']}>{title}</span>
      </span>
    </button>
  );
}
