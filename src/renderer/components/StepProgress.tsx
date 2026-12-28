import { useTexts } from '../i18n/language';
import { joinClasses } from './join-classes';
import styles from './StepProgress.module.css';

export function StepProgress({ done, total }: { done: number; total: number }) {
  const texts = useTexts();
  return (
    <div>
      <div className={styles['bar']} aria-hidden="true">
        {Array.from({ length: total }, (_, step) => (
          <span
            key={step}
            className={joinClasses(styles['step'], step < done ? styles['done'] : undefined)}
          />
        ))}
      </div>
      <p className={styles['text']}>{texts.board.steps(done, total)}</p>
    </div>
  );
}
