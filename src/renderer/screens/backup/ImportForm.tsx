import { useState, type SyntheticEvent } from 'react';
import type { BackupPreview } from '../../../shared/backup';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from '../../components/Form.module.css';
import { ImportPreview } from './ImportPreview';

export function ImportForm({ onDone }: { onDone: () => void }) {
  const texts = useTexts();
  const { backup, password: passwordTexts } = texts;
  const [file, setFile] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [preview, setPreview] = useState<BackupPreview>();
  if (preview) return <ImportPreview preview={preview} onDone={onDone} />;

  const choose = async () => {
    const result = await window.dalang.chooseBackup();
    setError(result.ok ? '' : texts.refusals[result.reason]);
    if (!result.ok || result.value === null) return;
    setFile(result.value);
    setPassword('');
  };
  const look = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!password) {
      setError(passwordTexts.missing);
      return;
    }
    setIsBusy(true);
    const result = await window.dalang.openBackup({ password });
    setIsBusy(false);
    if (result.ok) setPreview(result.value);
    else setError(texts.refusals[result.reason]);
  };
  return (
    <form className={styles['form']} onSubmit={(event) => void look(event)}>
      <p>{backup.importHelp}</p>
      <p aria-live="polite">{file}</p>
      {file ? (
        <TextField
          key={file}
          label={passwordTexts.name}
          type="password"
          autoComplete="off"
          autoFocus
          maxLength={200}
          value={password}
          error={error}
          onChange={(event) => {
            setPassword(event.target.value);
            setError('');
          }}
        />
      ) : (
        <p aria-live="polite">{error}</p>
      )}
      <div className={styles['actions']}>
        <Button variant={file ? 'normal' : 'primary'} onClick={() => void choose()}>
          {backup.choose}
        </Button>
        {file && (
          <Button type="submit" variant="primary" disabled={isBusy}>
            {isBusy ? passwordTexts.working : backup.look}
          </Button>
        )}
      </div>
    </form>
  );
}
