import { useState } from 'react';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { NewPasswordForm } from '../../components/NewPasswordForm';
import { useTexts } from '../../i18n/language';
import { KeyChoice } from './KeyChoice';

export function ExportForm({ onDone }: { onDone: () => void }) {
  const texts = useTexts();
  const { backup } = texts;
  const showNote = useNote();
  const [hasKeys, setHasKeys] = useState(false);

  const save = async (password: string) => {
    const result = await window.dalang.exportBackup({ password, hasKeys });
    if (!result.ok) return texts.refusals[result.reason];
    const file = result.value;
    if (file === null) return undefined;
    showNote((next) => next.backup.saved(file));
    onDone();
    return undefined;
  };
  return (
    <NewPasswordForm
      submitText={backup.save}
      onSubmit={save}
      help={backup.passwordHelp}
      extra={<Button onClick={onDone}>{texts.close}</Button>}
    >
      <p>{backup.inside}</p>
      <KeyChoice hasKeys={hasKeys} onChange={setHasKeys} />
      {hasKeys && <p>{backup.keysWarning}</p>}
      <p>{backup.never}</p>
    </NewPasswordForm>
  );
}
