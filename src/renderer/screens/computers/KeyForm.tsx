import { useState, type ReactNode, type SyntheticEvent } from 'react';
import type { Result } from '../../../shared/api';
import { Button } from '../../components/Button';
import form from '../../components/Form.module.css';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import { useSignIn } from './use-sign-in';
import { WaitForSignIn } from './WaitForSignIn';

interface KeyFormProps {
  label: string;
  help: string;
  missing: string;
  submitText: string;
  /** Without a sign-in there is nothing to finish in the browser. */
  opensBrowser?: boolean;
  onSubmit: (key: string) => Promise<Result<null>>;
  /** More buttons. */
  children?: ReactNode;
}

/** For something secret that is pasted once. It goes straight to the Vault. */
export function KeyForm(props: KeyFormProps) {
  const { label, help, missing, submitText, opensBrowser = false, onSubmit, children } = props;
  const texts = useTexts().computers;
  const [key, setKey] = useState('');
  const { error, setError, isBusy, run } = useSignIn();

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (key.trim()) void run(() => onSubmit(key));
    else setError(missing);
  };
  if (isBusy && opensBrowser) return <WaitForSignIn />;
  return (
    <form className={form['form']} onSubmit={submit}>
      <p>{help}</p>
      <TextField
        label={label}
        type="password"
        autoComplete="off"
        maxLength={1_000}
        value={key}
        error={error}
        onChange={(event) => {
          setKey(event.target.value);
          setError('');
        }}
      />
      <div className={form['actions']}>
        {children}
        <Button type="submit" variant="primary" disabled={isBusy}>
          {isBusy ? texts.checking : submitText}
        </Button>
      </div>
    </form>
  );
}
