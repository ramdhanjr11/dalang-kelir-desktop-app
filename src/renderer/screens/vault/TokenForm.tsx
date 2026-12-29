import { useState, type ReactNode, type SyntheticEvent } from 'react';
import type { Service } from '../../../shared/account';
import type { Result } from '../../../shared/api';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import form from '../../components/Form.module.css';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';

export type TokenService = Exclude<Service, 'ssh'>;

/** Another service has its own way to make a key. */
function findTokenPage(service: TokenService, address: string): string | undefined {
  if (service === 'github') return 'https://github.com/settings/personal-access-tokens/new';
  return service === 'gitlab' ? `${address}/-/user_settings/personal_access_tokens` : undefined;
}

interface TokenFormProps {
  service: TokenService;
  address: string;
  submitText: string;
  onSubmit: (token: string) => Promise<Result<null>>;
  onClose: () => void;
  /** Says what is wrong with the other fields, if anything is. */
  check?: () => string | undefined;
  children: ReactNode;
}

/** The token goes straight to the Vault and is not kept here. */
export function TokenForm(props: TokenFormProps) {
  const { service, address, submitText, onSubmit, onClose, check, children } = props;
  const page = findTokenPage(service, address);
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
      <p>{vault.tokenHelps[service]}</p>
      <div className={form['actions']}>
        {page && (
          <Button onClick={() => void window.dalang.openLink({ url: page })}>
            {vault.makeToken}
          </Button>
        )}
        <CloseButton>{close}</CloseButton>
        <Button type="submit" variant="primary" disabled={isBusy}>
          {isBusy ? vault.connecting : submitText}
        </Button>
      </div>
    </form>
  );
}
