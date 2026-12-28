import type { Report } from '../../../shared/report';
import { useTexts } from '../../i18n/language';
import styles from './ReportGroups.module.css';
import { describeLine } from './write-report';

export function ReportGroups({ report: { day, groups } }: { report: Report }) {
  const texts = useTexts().report;
  if (groups.length === 0) return <p className={styles['empty']}>{texts.empty}</p>;
  return (
    <div className={styles['groups']}>
      {groups.map(({ projectId, name = texts.otherWork, lines }) => (
        <section key={projectId} aria-label={name}>
          <h3 className={styles['name']}>{name}</h3>
          <ul className={styles['lines']}>
            {lines.map((line) => (
              <li key={line.id} className={styles['line']}>
                <span className={styles['status']} data-status={line.status}>
                  {texts.statuses[line.status]}
                </span>
                <span>{describeLine(line, texts)}</span>
                <button
                  type="button"
                  className={styles['leaveOut']}
                  aria-label={texts.leaveOut(line.text)}
                  title={texts.leaveOut(line.text)}
                  onClick={() => {
                    void window.dalang.leaveOutOfReport({ projectId, day, lineId: line.id });
                  }}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
