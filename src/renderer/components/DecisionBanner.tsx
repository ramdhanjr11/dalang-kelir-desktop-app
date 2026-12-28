import type { PendingAction } from '../../shared/board';
import { useTexts } from '../i18n/language';
import { useLeaveSoftly } from '../motion/leave-softly';
import { Button } from './Button';
import styles from './DecisionBanner.module.css';
import { GlassPanel } from './GlassPanel';

const handPath =
  'M8 13V5.5a1.5 1.5 0 013 0V12M11 11V4a1.5 1.5 0 013 0v8M14 11.5v-6a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1c-2 0-3.5-1-4.5-2.5L3.2 14.5a1.6 1.6 0 012.6-1.8L8 15';

interface DecisionBannerProps {
  action: PendingAction;
  /** Which task and agent ask for it. */
  origin: string;
  onApprove: () => void;
  onAskForChanges: () => void;
}

export function DecisionBanner(props: DecisionBannerProps) {
  const { action, origin, onApprove, onAskForChanges } = props;
  const texts = useTexts().board;
  const ref = useLeaveSoftly();
  return (
    <GlassPanel ref={ref} className={styles['banner']} aria-label={texts.needsDecision}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className={styles['icon']}>
        <path d={handPath} />
      </svg>
      <div className={styles['content']}>
        <h2 className={styles['question']}>{action.question}</h2>
        <p>
          {origin} {action.effect}
        </p>
        <code className={styles['command']}>{action.command}</code>
      </div>
      <div className={styles['actions']}>
        <Button variant="ask" onClick={onApprove}>
          {action.approveText}
        </Button>
        <Button onClick={onAskForChanges}>{texts.askForChanges}</Button>
      </div>
    </GlassPanel>
  );
}
