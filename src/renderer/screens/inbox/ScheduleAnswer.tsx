import type { ScheduleItem } from '../../../shared/inbox';
import { useHeldAnswer } from '../../app/use-held-answer';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './InboxDetail.module.css';

export function ScheduleAnswer({ item }: { item: ScheduleItem }) {
  const texts = useTexts().schedule;
  const { hold } = useHeldAnswer();
  const { id, title, waiting } = item.schedule;
  const ref = { projectId: item.project.id, scheduleId: id };
  return (
    <>
      {waiting && <p className={styles['text']}>{texts.reasons[waiting.reason]}</p>}
      <div className={styles['actions']}>
        <Button
          variant="go"
          onClick={() => {
            hold({
              itemId: item.id,
              title,
              send: () => window.dalang.approveSchedule(ref),
              note: ({ board }) => board.started(title),
            });
          }}
        >
          {texts.shortStart}
        </Button>
        <Button
          onClick={() => {
            hold({
              itemId: item.id,
              title,
              send: () => window.dalang.skipSchedule(ref),
              note: ({ inbox }) => `${title}: ${inbox.answers.skipped}`,
            });
          }}
        >
          {texts.shortSkip}
        </Button>
      </div>
    </>
  );
}
