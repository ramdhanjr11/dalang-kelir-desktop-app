import { useState, type ReactNode, type SyntheticEvent } from 'react';
import { SHORTEST_PASSWORD } from '../../shared/vault';
import { useTexts } from '../i18n/language';
import { Button } from './Button';
import styles from './Form.module.css';
import { TextField } from './TextField';

export interface NewPasswordFormProps {
  submitText: string;
  /** Gives back what went wrong, or nothing. */
  onSubmit: (password: string) => Promise<string | undefined>;
  /** Shown above the fields. */
  children: ReactNode;
  help: string;
  /** Another button next to the main one. */
  extra?: ReactNode;
}

/** For a password that cannot be recovered, so it is typed twice. */
export function NewPasswordForm(props: NewPasswordFormProps) {
  const texts = useTexts().password;
  const [password, setPassword] = useState('');
  const [repeated, setRepeated] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (password.length < SHORTEST_PASSWORD) {
      setError(texts.tooShort(SHORTEST_PASSWORD));
      return;
    }
    if (password !== repeated) {
      setError(texts.different);
      return;
    }
    setIsBusy(true);
    setError((await props.onSubmit(password)) ?? '');
    setIsBusy(false);
  };
  const field = { type: 'password', autoComplete: 'new-password', maxLength: 200 } as const;
  return (
    <form className={styles['form']} onSubmit={(event) => void submit(event)}>
      {props.children}
      <TextField
        {...field}
        label={texts.name}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          setError('');
        }}
      />
      <TextField
        {...field}
        label={texts.repeat}
        value={repeated}
        error={error}
        onChange={(event) => {
          setRepeated(event.target.value);
          setError('');
        }}
      />
      <p>{props.help}</p>
      <div className={styles['actions']}>
        {props.extra}
        <Button type="submit" variant="primary" disabled={isBusy}>
          {isBusy ? texts.working : props.submitText}
        </Button>
      </div>
    </form>
  );
}
