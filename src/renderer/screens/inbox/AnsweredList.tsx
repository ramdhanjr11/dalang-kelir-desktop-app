import type { Answered } from '../../../shared/inbox';
import { useTexts } from '../../i18n/language';
import styles from './InboxList.module.css';

/** What was decided today, so an answer can be found again. */
export function AnsweredList({ answered }: { answered: Answered[] }) {
  const texts = useTexts().inbox;
  if (answered.length === 0) return null;
  return (
    <section aria-label={texts.answered}>
      <h2 className={styles['heading']}>{texts.answered}</h2>
      <ul className={styles['list']}>
        {answered.map(({ id, title, projectName, answer, text }) => (
          <li key={id} className={styles['answered']}>
            <span className={styles['title']}>{title}</span>
            <span className={styles['soft']}>
              {texts.answers[answer]}
              {text && `: ${text}`}
            </span>
            <span className={styles['soft']}>{projectName}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
