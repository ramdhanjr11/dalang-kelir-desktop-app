import type { ProjectSummary } from '../../shared/project';
import { useTexts } from '../i18n/language';
import styles from './AwakeStatus.module.css';

/** Says that the computer stays awake, and because of which projects. */
export function AwakeStatus({ projects }: { projects: ProjectSummary[] }) {
  const texts = useTexts().awake;
  const names = projects.filter(({ isKeepingAwake }) => isKeepingAwake).map(({ name }) => name);
  if (names.length === 0) return null;
  return (
    <p className={styles['status']} title={names.join(', ')}>
      <svg viewBox="0 0 24 24" className={styles['icon']} aria-hidden="true">
        <path d="M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </svg>
      <span className={styles['words']}>
        {texts.status}
        <span className={styles['names']}>{names.join(', ')}</span>
      </span>
    </p>
  );
}
