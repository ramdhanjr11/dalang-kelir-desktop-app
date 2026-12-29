import { useState, type ReactNode, type SyntheticEvent } from 'react';
import type { Result } from '../../../shared/api';
import type { Server, ServerKey } from '../../../shared/server';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import form from '../../components/Form.module.css';
import { useTexts } from '../../i18n/language';
import { KeyFileField } from './KeyFileField';
import styles from './ServerForm.module.css';

interface ServerFormProps {
  /** Gives the server, or what is wrong with the fields. */
  readServer: () => Server | string;
  submitText: string;
  onSubmit: (server: Server, key: ServerKey) => Promise<Result<null>>;
  onClose: () => void;
  children: ReactNode;
}

interface Found {
  server: Server;
  hostKey: string;
  fingerprint: string;
}

/** First shows what identifies the server. Only then does the app sign in there. */
export function ServerForm(props: ServerFormProps) {
  const { readServer, submitText, onSubmit, onClose, children } = props;
  const { vault, close, refusals } = useTexts();
  const [keyFile, setKeyFile] = useState<string>();
  const [found, setFound] = useState<Found>();
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const check = async () => {
    const server = readServer();
    if (typeof server === 'string') return server;
    const result = await window.dalang.checkServer(server);
    if (!result.ok) return refusals[result.reason];
    setFound({ server, ...result.value });
    return '';
  };
  const connect = async ({ server, hostKey }: Found) => {
    const result = await onSubmit(server, { hostKey, keyFile });
    if (!result.ok) return refusals[result.reason];
    onClose();
    return '';
  };
  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    setIsBusy(true);
    setError(await (found ? connect(found) : check()));
    setIsBusy(false);
  };
  const next = found ? vault.fingerprintMatches : submitText;
  return (
    <form className={form['form']} onSubmit={(event) => void submit(event)}>
      {found ? (
        <div className={styles['found']}>
          <p>{vault.fingerprintOf(found.server.host)}</p>
          <code className={styles['print']}>{found.fingerprint}</code>
          <p>{vault.fingerprintHelp}</p>
        </div>
      ) : (
        <>
          {children}
          <KeyFileField file={keyFile} onChange={setKeyFile} />
          <p>{vault.serverHelp}</p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className={form['actions']}>
        {found && (
          <Button
            onClick={() => {
              setFound(undefined);
              setError('');
            }}
          >
            {vault.back}
          </Button>
        )}
        <CloseButton>{close}</CloseButton>
        <Button type="submit" variant="primary" disabled={isBusy}>
          {isBusy ? vault.connecting : next}
        </Button>
      </div>
    </form>
  );
}
