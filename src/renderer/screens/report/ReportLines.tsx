import type { ReportLine } from '../../../shared/report';
import { useTexts } from '../../i18n/language';
import styles from './ReportGroups.module.css';
import { describeLine, explainLine } from './write-report';

interface ReportLinesProps {
  projectId: string;
  day: string;
  lines: ReportLine[];
}

export function ReportLines({ projectId, day, lines }: ReportLinesProps) {
  const allTexts = useTexts();
  const texts = allTexts.report;
  return (
    <ul className={styles['lines']}>
      {lines.map((line) => (
        <li key={line.id} className={styles['line']}>
          <span className={styles['status']} data-status={line.status}>
            {texts.statuses[line.status]}
          </span>
          <div>
            {describeLine(line, texts)}
            {explainLine(line, allTexts).map((text) => (
              <p key={text} className={styles['explanation']}>
                {text}
              </p>
            ))}
          </div>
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
  );
}
