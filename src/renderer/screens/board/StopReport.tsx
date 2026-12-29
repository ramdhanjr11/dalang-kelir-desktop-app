import type { AgentStop } from '../../../shared/agent';
import { ClaudeSignIn } from '../../components/ClaudeSignIn';
import { useTexts } from '../../i18n/language';
import styles from './StopReport.module.css';

/** Why the agent is not working now, and what it said last. */
export function StopReport({ stop }: { stop: AgentStop }) {
  const texts = useTexts().board;
  return (
    <div className={styles['report']}>
      <p className={styles['reason']}>
        {stop.failure ? texts.failures[stop.failure] : texts.stops[stop.reason]}
      </p>
      {stop.detail && <p className={styles['detail']}>{stop.detail}</p>}
      {stop.failure === 'signed_out' && <ClaudeSignIn />}
    </div>
  );
}
