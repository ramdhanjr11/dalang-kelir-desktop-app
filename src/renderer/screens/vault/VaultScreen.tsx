import { useState } from 'react';
import type { Project } from '../../../shared/board';
import type { VaultStatus } from '../../../shared/vault';
import { useLoaded } from '../../app/use-loaded';
import { GlassPanel } from '../../components/GlassPanel';
import { LoadMessage } from '../../components/LoadMessage';
import { useTexts } from '../../i18n/language';
import { AccessPanel } from './AccessPanel';
import { AccountsPanel } from './AccountsPanel';
import { CreateVault } from './CreateVault';
import { OpenVault } from './OpenVault';
import { StartOverDialog } from './StartOverDialog';
import { UnlockForm } from './UnlockForm';
import { UnreadableVault } from './UnreadableVault';
import styles from './VaultScreen.module.css';

const load = () => window.dalang.getVault();

function VaultPanel({ status, onStartOver }: { status: VaultStatus; onStartOver: () => void }) {
  if (status === 'open') return <OpenVault />;
  if (status === 'empty') return <CreateVault />;
  if (status === 'locked') return <UnlockForm onStartOver={onStartOver} />;
  return <UnreadableVault onStartOver={onStartOver} />;
}

interface VaultScreenProps {
  projects: Project[];
  /** Missing while there is no project. */
  current: Project | undefined;
}

export function VaultScreen({ projects, current }: VaultScreenProps) {
  const texts = useTexts().vault;
  const [isAsking, setIsAsking] = useState(false);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const { status, accounts } = state.value;
  const isOpen = status === 'open';
  return (
    <div className={styles['screen']}>
      <div>
        <h1 className={styles['title']}>{texts.title}</h1>
        <p className={styles['help']}>{texts.help}</p>
      </div>
      {/* The key lets every state come in softly. */}
      <GlassPanel key={status} className={isOpen ? styles['panel'] : styles['narrow']}>
        <VaultPanel
          status={status}
          onStartOver={() => {
            setIsAsking(true);
          }}
        />
      </GlassPanel>
      {(isOpen || accounts.length > 0) && (
        <div className={styles['columns']}>
          <AccountsPanel accounts={accounts} projects={projects} isOpen={isOpen} />
          {current && accounts.length > 0 && (
            <AccessPanel accounts={accounts} projects={projects} current={current} />
          )}
        </div>
      )}
      {isAsking && (
        <StartOverDialog
          onClose={() => {
            setIsAsking(false);
          }}
        />
      )}
    </div>
  );
}
