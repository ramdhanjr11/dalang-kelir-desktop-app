import type { Work } from '../../../shared/work';
import { useFollowEnd } from '../../app/use-follow-end';
import { useLanguage, useTexts } from '../../i18n/language';
import { describeEntry } from './describe-entry';
import { formatTime } from './format-time';
import styles from './LogView.module.css';

export function LogView({ work: { log, isLogCut } }: { work: Work }) {
  const texts = useTexts();
  const { language } = useLanguage();
  const { ref, onScroll } = useFollowEnd(log.at(-1)?.id);
  return (
    <div
      ref={ref}
      role="log"
      aria-label={texts.work.log}
      tabIndex={0}
      className={styles['log']}
      onScroll={onScroll}
    >
      {isLogCut && <p className={styles['hint']}>{texts.work.cutLog}</p>}
      {log.length === 0 && <p className={styles['hint']}>{texts.work.noLog}</p>}
      {log.map((entry) => {
        const { title, detail, isCode } = describeEntry(entry, texts);
        return (
          <div key={entry.id} className={styles['entry']}>
            <time dateTime={entry.createdAt}>{formatTime(entry.createdAt, language)}</time>
            <div>
              {title && <p className={styles['title']}>{title}</p>}
              {detail && (isCode ? <code>{detail}</code> : <p>{detail}</p>)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
