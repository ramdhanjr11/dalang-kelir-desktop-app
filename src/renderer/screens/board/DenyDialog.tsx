import { useState } from 'react';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import { Dialog } from '../../components/Dialog';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from '../../components/Form.module.css';

interface DenyDialogProps {
  onDeny: (message: string) => void;
  onClose: () => void;
}

export function DenyDialog({ onDeny, onClose }: DenyDialogProps) {
  const texts = useTexts();
  const [message, setMessage] = useState('');
  return (
    <Dialog title={texts.board.denyTitle} onClose={onClose}>
      <form
        className={styles['form']}
        onSubmit={(event) => {
          event.preventDefault();
          onDeny(message.trim());
        }}
      >
        <p>{texts.board.denyHelp}</p>
        <TextField
          label={texts.board.denyMessage}
          value={message}
          maxLength={5_000}
          onChange={(event) => {
            setMessage(event.target.value);
          }}
        />
        <div className={styles['actions']}>
          <CloseButton>{texts.cancel}</CloseButton>
          <Button type="submit" variant="danger">
            {texts.board.deny}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
