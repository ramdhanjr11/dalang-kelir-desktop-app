import type { Result } from '../../../shared/api';
import { doesPass, type Schedule } from '../../../shared/schedule';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { useLanguage, useTexts } from '../../i18n/language';
import { describePlan } from './describe-plan';
import styles from './ScheduleList.module.css';

interface ScheduleListProps {
  projectId: string;
  schedules: Schedule[];
}

export function ScheduleList({ projectId, schedules }: ScheduleListProps) {
  const texts = useTexts().schedule;
  const { language } = useLanguage();
  const showNote = useNote();
  const send = (request: Promise<Result<null>>) => {
    void request.then((result) => {
      if (!result.ok) showNote(({ refusals }) => refusals[result.reason]);
    });
  };
  if (schedules.length === 0) return <p>{texts.none}</p>;
  return (
    <ul className={styles['list']}>
      {schedules.map((schedule) => {
        const { id, title, waiting } = schedule;
        const ref = { projectId, scheduleId: id };
        const needsYou = waiting !== undefined && !doesPass(waiting.reason);
        return (
          <li key={id} className={styles['row']} data-needs-you={needsYou || undefined}>
            <div className={styles['words']}>
              <h3>{title}</h3>
              <p>{describePlan(schedule, texts, language)}</p>
              {waiting && <p className={styles['reason']}>{texts.reasons[waiting.reason]}</p>}
            </div>
            <div className={styles['actions']}>
              {needsYou && (
                <>
                  <Button
                    variant="go"
                    aria-label={texts.startNow(title)}
                    onClick={() => {
                      send(window.dalang.approveSchedule(ref));
                    }}
                  >
                    {texts.shortStart}
                  </Button>
                  <Button
                    aria-label={texts.skip(title)}
                    onClick={() => {
                      send(window.dalang.skipSchedule(ref));
                    }}
                  >
                    {texts.shortSkip}
                  </Button>
                </>
              )}
              <Button
                variant="danger"
                aria-label={texts.remove(title)}
                onClick={() => {
                  send(window.dalang.removeSchedule(ref));
                }}
              >
                {texts.shortRemove}
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
