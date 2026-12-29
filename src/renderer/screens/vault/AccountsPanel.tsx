import { useState } from 'react';
import type { Account } from '../../../shared/account';
import type { Project } from '../../../shared/board';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import styles from './AccountsPanel.module.css';
import { ConnectDialog } from './ConnectDialog';
import { DisconnectDialog } from './DisconnectDialog';
import { findUsers } from './find-users';
import { ReplaceKeyDialog } from './ReplaceKeyDialog';

interface AccountsPanelProps {
  accounts: Account[];
  projects: Project[];
  /** A new key can only be saved while the Vault is unlocked. */
  isOpen: boolean;
}

type Open = { kind: 'connect' } | { kind: 'replace' | 'disconnect'; account: Account };

export function AccountsPanel({ accounts, projects, isOpen }: AccountsPanelProps) {
  const texts = useTexts().vault;
  const [open, setOpen] = useState<Open>();
  const close = () => {
    setOpen(undefined);
  };
  return (
    <GlassPanel className={styles['panel']}>
      <h2 className={styles['title']}>{texts.accounts}</h2>
      {accounts.length === 0 && <p>{texts.noAccounts}</p>}
      <ul className={styles['list']}>
        {accounts.map((account) => (
          <li key={account.id}>
            <Card className={styles['card']}>
              <div>
                <h3 className={styles['name']}>{account.name}</h3>
                <p className={styles['soft']}>
                  {texts.services[account.service]}, {account.login}
                </p>
                <p className={styles['soft']}>{texts.usedBy(findUsers(account, projects))}</p>
                {!account.hasKey && <p>{texts.noKey}</p>}
              </div>
              <div className={styles['actions']}>
                <Button
                  disabled={!isOpen}
                  aria-label={(account.hasKey ? texts.replaceOf : texts.addKeyOf)(account.name)}
                  onClick={() => {
                    setOpen({ kind: 'replace', account });
                  }}
                >
                  {account.hasKey ? texts.replace : texts.addKey}
                </Button>
                <Button
                  variant="danger"
                  aria-label={texts.disconnectOf(account.name)}
                  onClick={() => {
                    setOpen({ kind: 'disconnect', account });
                  }}
                >
                  {texts.disconnect}
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <Button
        variant={accounts.length === 0 ? 'primary' : 'normal'}
        disabled={!isOpen}
        onClick={() => {
          setOpen({ kind: 'connect' });
        }}
      >
        {texts.connect}
      </Button>
      {open?.kind === 'connect' && <ConnectDialog onClose={close} />}
      {open?.kind === 'replace' && <ReplaceKeyDialog account={open.account} onClose={close} />}
      {open?.kind === 'disconnect' && (
        <DisconnectDialog
          account={open.account}
          users={findUsers(open.account, projects)}
          onClose={close}
        />
      )}
    </GlassPanel>
  );
}
