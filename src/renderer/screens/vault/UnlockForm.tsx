import { useState, type SyntheticEvent } from 'react';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import form from '../../components/Form.module.css';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './VaultScreen.module.css';

export function UnlockForm({ onStartOver }: { onStartOver: () => void }) {
  const { vault, password: texts, refusals } = useTexts();
  const showNote = useNote();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const unlock = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!password) {
      setError(texts.missing);
      return;
    }
    setIsBusy(true);
    const result = await window.dalang.unlockVault({ password });
    setIsBusy(false);
    if (result.ok) showNote((next) => next.vault.unlocked);
    else setError(refusals[result.reason]);
  };
  return (
    <form className={form['form']} onSubmit={(event) => void unlock(event)}>
      <h2 className={styles['name']}>{vault.locked}</h2>
      <p>{vault.lockedHelp}</p>
      <TextField
        label={texts.name}
        type="password"
        autoComplete="current-password"
        maxLength={200}
        value={password}
        error={error}
        onChange={(event) => {
          setPassword(event.target.value);
          setError('');
        }}
      />
      <div className={form['actions']}>
        <Button onClick={onStartOver}>{vault.forgot}</Button>
        <Button type="submit" variant="primary" disabled={isBusy}>
          {isBusy ? texts.working : vault.unlock}
        </Button>
      </div>
    </form>
  );
}
