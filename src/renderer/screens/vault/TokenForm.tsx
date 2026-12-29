import { useState, type ReactNode, type SyntheticEvent } from 'react';
import type { Result } from '../../../shared/api';
import { Button } from '../../components/Button';
import form from '../../components/Form.module.css';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';

const NEW_TOKEN = 'https://github.com/settings/personal-access-tokens/new';

interface TokenFormProps {
  submitText: string;
  onSubmit: (token: string) => Promise<Result<null>>;
  onClose: () => void;
  /** Says what is wrong with the other fields, if anything is. */
  check?: () => string | undefined;
  children: ReactNode;
}

/** The token goes straight to the Vault and is not kept here. */
export function TokenForm({ submitText, onSubmit, onClose, check, children }: TokenFormProps) {
  const { vault, close, refusals } = useTexts();
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const problem = check?.() ?? (token.trim() ? undefined : vault.tokenMissing);
    setError(problem ?? '');
    if (problem) return;
    setIsBusy(true);
    const result = await onSubmit(token);
    setIsBusy(false);
    if (result.ok) onClose();
    else setError(refusals[result.reason]);
  };
  return (
    <form className={form['form']} onSubmit={(event) => void submit(event)}>
      {children}
      <TextField
        label={vault.token}
        type="password"
        autoComplete="off"
        maxLength={500}
        value={token}
        error={error}
        onChange={(event) => {
          setToken(event.target.value);
          setError('');
        }}
      />
      <p>{vault.tokenHelp}</p>
      <div className={form['actions']}>
        <Button onClick={() => void window.dalang.openLink({ url: NEW_TOKEN })}>
          {vault.makeToken}
        </Button>
        <Button onClick={onClose}>{close}</Button>
        <Button type="submit" variant="primary" disabled={isBusy}>
          {isBusy ? vault.connecting : submitText}
        </Button>
      </div>
    </form>
  );
}
