import type { BackupAccount, ImportChoice } from '../../../shared/backup';
import { Card } from '../../components/Card';
import { useTexts } from '../../i18n/language';
import { KeyChoice } from './KeyChoice';
import styles from './Keys.module.css';

interface ImportAccountsProps {
  accounts: BackupAccount[];
  mode: ImportChoice['mode'];
  hasKeys: boolean;
  onChange: (hasKeys: boolean) => void;
}

/** Says for each account what happens to its key. */
export function ImportAccounts({ accounts, mode, hasKeys, onChange }: ImportAccountsProps) {
  const { backup, vault } = useTexts();
  if (accounts.length === 0) return null;
  return (
    <>
      <KeyChoice hasKeys={hasKeys} onChange={onChange} />
      {hasKeys && (
        <Card>
          <ul className={styles['accounts']}>
            {accounts.map(({ id, name, service, login, state }) => (
              <li key={id}>
                {name} ({vault.services[service]}, {login}):{' '}
                {state === 'has_key' ? backup.hasKey[mode] : backup.keyStates[state]}
              </li>
            ))}
          </ul>
          <p>{backup.keysHelp}</p>
        </Card>
      )}
    </>
  );
}
