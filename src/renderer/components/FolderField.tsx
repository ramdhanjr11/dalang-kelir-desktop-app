import type { RefusalReason } from '../../shared/api';
import { useTexts } from '../i18n/language';
import { Button } from './Button';
import styles from './FolderField.module.css';
import { TextField } from './TextField';

interface FolderFieldProps {
  folder: string;
  error: string | undefined;
  onChoose: (folder: string) => void;
  onRefuse: (reason: RefusalReason) => void;
}

/** A folder can only be picked, so a typing mistake cannot point somewhere else. */
export function FolderField({ folder, error, onChoose, onRefuse }: FolderFieldProps) {
  const texts = useTexts().project;
  const pick = async () => {
    const result = await window.dalang.chooseFolder();
    if (!result.ok) onRefuse(result.reason);
    else if (result.value) onChoose(result.value);
  };
  return (
    <div className={styles['folder']}>
      <TextField
        label={texts.folder}
        value={folder}
        placeholder={texts.noFolder}
        readOnly
        error={error}
      />
      <Button onClick={() => void pick()}>{texts.chooseFolder}</Button>
    </div>
  );
}
