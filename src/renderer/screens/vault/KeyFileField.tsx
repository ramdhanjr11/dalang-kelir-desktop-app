import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './ServerForm.module.css';

interface KeyFileFieldProps {
  file: string | undefined;
  onChange: (file: string | undefined) => void;
}

/** Only where the file is gets saved, never what is in it. */
export function KeyFileField({ file, onChange }: KeyFileFieldProps) {
  const texts = useTexts().vault;
  const pick = async () => {
    const result = await window.dalang.chooseKeyFile();
    if (result.ok && result.value) onChange(result.value);
  };
  return (
    <div className={styles['file']}>
      <span>{file ?? texts.usualKeys}</span>
      <Button onClick={() => void pick()}>{texts.chooseKeyFile}</Button>
      {file && (
        <Button
          onClick={() => {
            onChange(undefined);
          }}
        >
          {texts.useUsualKeys}
        </Button>
      )}
    </div>
  );
}
