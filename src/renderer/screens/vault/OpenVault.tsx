import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './VaultScreen.module.css';

export function OpenVault() {
  const texts = useTexts().vault;
  const showNote = useNote();
  const lock = async () => {
    const result = await window.dalang.lockVault();
    showNote((next) => (result.ok ? next.vault.nowLocked : next.refusals[result.reason]));
  };
  return (
    <div className={styles['row']}>
      <div>
        <h2 className={styles['name']}>{texts.isOpen}</h2>
        <p>{texts.openHelp}</p>
      </div>
      <Button onClick={() => void lock()}>{texts.lock}</Button>
    </div>
  );
}
