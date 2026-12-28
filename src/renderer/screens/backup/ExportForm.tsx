import { useState, type SyntheticEvent } from 'react';
import { SHORTEST_PASSWORD } from '../../../shared/backup';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from '../board/DialogForm.module.css';

export function ExportForm({ onDone }: { onDone: () => void }) {
  const texts = useTexts();
  const { backup } = texts;
  const showNote = useNote();
  const [password, setPassword] = useState('');
  const [repeated, setRepeated] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const save = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (password.length < SHORTEST_PASSWORD) {
      setError(backup.tooShort(SHORTEST_PASSWORD));
      return;
    }
    if (password !== repeated) {
      setError(backup.different);
      return;
    }
    setIsBusy(true);
    const result = await window.dalang.exportBackup({ password });
    setIsBusy(false);
    if (!result.ok) setError(texts.refusals[result.reason]);
    if (!result.ok || result.value === null) return;
    const file = result.value;
    showNote((next) => next.backup.saved(file));
    onDone();
  };
  return (
    <form className={styles['form']} onSubmit={(event) => void save(event)}>
      <p>{backup.inside}</p>
      <p>{backup.never}</p>
      <TextField
        label={backup.password}
        type="password"
        autoComplete="new-password"
        maxLength={200}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          setError('');
        }}
      />
      <TextField
        label={backup.repeat}
        type="password"
        autoComplete="new-password"
        maxLength={200}
        value={repeated}
        error={error}
        onChange={(event) => {
          setRepeated(event.target.value);
          setError('');
        }}
      />
      <p>{backup.passwordHelp}</p>
      <div className={styles['actions']}>
        <Button onClick={onDone}>{texts.close}</Button>
        <Button type="submit" variant="primary" disabled={isBusy}>
          {isBusy ? backup.working : backup.save}
        </Button>
      </div>
    </form>
  );
}
