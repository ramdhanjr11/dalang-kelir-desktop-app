import { Button } from '../../components/Button';
import form from '../../components/Form.module.css';
import { useTexts } from '../../i18n/language';
import styles from './VaultScreen.module.css';

export function UnreadableVault({ onStartOver }: { onStartOver: () => void }) {
  const texts = useTexts().vault;
  return (
    <div className={form['form']}>
      <h2 className={styles['name']}>{texts.unreadable}</h2>
      <p>{texts.unreadableHelp}</p>
      <div className={form['actions']}>
        <Button variant="danger" onClick={onStartOver}>
          {texts.startOver}
        </Button>
      </div>
    </div>
  );
}
