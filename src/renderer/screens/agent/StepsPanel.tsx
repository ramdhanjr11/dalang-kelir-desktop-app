import type { Work } from '../../../shared/work';
import { GlassPanel } from '../../components/GlassPanel';
import { joinClasses } from '../../components/join-classes';
import { StepProgress } from '../../components/StepProgress';
import { useTexts } from '../../i18n/language';
import styles from './StepsPanel.module.css';

export function StepsPanel({ work: { task, plan } }: { work: Work }) {
  const texts = useTexts().work;
  const done = task.steps?.done ?? 0;
  const stateOf = (index: number) => {
    if (index < done) return 'done';
    return index === done && task.status === 'running' ? 'current' : 'next';
  };
  return (
    <GlassPanel className={styles['panel']}>
      <h2 className={styles['title']}>{texts.steps}</h2>
      {task.steps && <StepProgress {...task.steps} />}
      {plan.length === 0 && !task.steps && <p className={styles['empty']}>{texts.noSteps}</p>}
      <ol className={styles['steps']}>
        {plan.map((step, index) => {
          const state = stateOf(index);
          return (
            <li key={`${String(index)} ${step}`} className={styles['step']}>
              <span aria-hidden="true" className={joinClasses(styles['mark'], styles[state])}>
                {state === 'done' && '✓'}
              </span>
              <span>
                {step}
                <span className={styles['state']}>{texts.step[state]}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </GlassPanel>
  );
}
