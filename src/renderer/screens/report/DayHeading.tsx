import { dayOf, moveDay } from '../../../shared/day';
import { reportStatuses, type Report } from '../../../shared/report';
import { Button } from '../../components/Button';
import { useLanguage, useTexts } from '../../i18n/language';
import styles from './ReportScreen.module.css';
import { formatDay } from './write-report';

interface DayHeadingProps {
  report: Report;
  onOpen: (day: string) => void;
}

export function DayHeading({ report: { day, firstDay, groups }, onOpen }: DayHeadingProps) {
  const texts = useTexts().report;
  const { language } = useLanguage();
  const lines = groups.flatMap((group) => group.lines);
  const counts = reportStatuses.flatMap((status) => {
    const count = lines.filter((line) => line.status === status).length;
    return count > 0 ? [`${texts.statuses[status]} ${String(count)}`] : [];
  });
  return (
    <div className={styles['heading']}>
      <div>
        <h2 className={styles['day']}>{formatDay(day, language)}</h2>
        <p className={styles['soft']}>{counts.join(', ')}</p>
      </div>
      <div className={styles['arrows']}>
        <Button
          aria-label={texts.previousDay}
          title={texts.previousDay}
          disabled={day <= firstDay}
          onClick={() => {
            onOpen(moveDay(day, -1));
          }}
        >
          ‹
        </Button>
        <Button
          aria-label={texts.nextDay}
          title={texts.nextDay}
          disabled={day >= dayOf(new Date())}
          onClick={() => {
            onOpen(moveDay(day, 1));
          }}
        >
          ›
        </Button>
      </div>
    </div>
  );
}
