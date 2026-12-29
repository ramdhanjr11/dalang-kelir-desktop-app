import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import styles from './ComputersScreen.module.css';
import { LeaveButton } from './LeaveButton';

export function RecoveryKeyPanel() {
  const texts = useTexts().computers;
  const showNote = useNote();
  const copy = async () => {
    const result = await window.dalang.copyRecoveryKey();
    showNote((next) => (result.ok ? next.computers.copied : next.refusals[result.reason]));
  };
  return (
    <GlassPanel className={styles['panel']}>
      <div>
        <h2 className={styles['name']}>{texts.keep}</h2>
        <p>{texts.keepHelp}</p>
      </div>
      <div className={styles['actions']}>
        <Button variant="primary" onClick={() => void copy()}>
          {texts.copy}
        </Button>
        <LeaveButton />
      </div>
    </GlassPanel>
  );
}
