import { useState } from 'react';
import { useNote } from '../../app/use-note';
import { Dialog } from '../../components/Dialog';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import { TokenForm } from './TokenForm';

export function ConnectDialog({ onClose }: { onClose: () => void }) {
  const texts = useTexts().vault;
  const showNote = useNote();
  const [typed, setTyped] = useState('GitHub');
  const name = typed.trim();
  const connect = async (token: string) => {
    const result = await window.dalang.connectAccount({ name, token });
    if (result.ok) showNote((next) => next.vault.connected(name));
    return result;
  };
  return (
    <Dialog title={texts.connect} onClose={onClose}>
      <TokenForm
        submitText={texts.connectConfirm}
        onSubmit={connect}
        onClose={onClose}
        check={() => (name ? undefined : texts.nameMissing)}
      >
        <TextField
          label={texts.name}
          maxLength={60}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
          }}
        />
      </TokenForm>
    </Dialog>
  );
}
