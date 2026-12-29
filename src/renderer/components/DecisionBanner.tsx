import type { Action } from '../../shared/permission';
import { useTexts } from '../i18n/language';
import { useLeaveSoftly } from '../motion/leave-softly';
import { Button } from './Button';
import styles from './DecisionBanner.module.css';
import { GlassPanel } from './GlassPanel';

const handPath =
  'M8 13V5.5a1.5 1.5 0 013 0V12M11 11V4a1.5 1.5 0 013 0v8M14 11.5v-6a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1c-2 0-3.5-1-4.5-2.5L3.2 14.5a1.6 1.6 0 012.6-1.8L8 15';

interface DecisionBannerProps {
  action: Action;
  agent: string;
  taskTitle: string;
  /** Why the answer did not arrive, if it did not. */
  problem: string | undefined;
  onApprove: () => void;
  onDeny: () => void;
}

export function DecisionBanner(props: DecisionBannerProps) {
  const { action, agent, taskTitle, problem, onApprove, onDeny } = props;
  const texts = useTexts().board;
  const ref = useLeaveSoftly();
  return (
    <GlassPanel ref={ref} className={styles['banner']} aria-label={texts.needsDecision}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className={styles['icon']}>
        <path d={handPath} />
      </svg>
      <div className={styles['content']}>
        <h2 className={styles['question']}>{texts.questions[action.kind](agent)}</h2>
        <p>{texts.requestOf(taskTitle, action.reason)}</p>
        <code className={styles['command']}>{action.command}</code>
        <p>{texts.effects[action.kind](action.target)}</p>
        {problem && <p role="alert">{problem}</p>}
      </div>
      <div className={styles['actions']}>
        <Button variant="ask" onClick={onApprove}>
          {texts.approvals[action.kind]}
        </Button>
        <Button onClick={onDeny}>{texts.deny}</Button>
      </div>
    </GlassPanel>
  );
}
