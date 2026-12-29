import { useState } from 'react';
import type { VaultStatus } from '../../../shared/vault';
import { useLoaded } from '../../app/use-loaded';
import { GlassPanel } from '../../components/GlassPanel';
import { LoadMessage } from '../../components/LoadMessage';
import { useTexts } from '../../i18n/language';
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

export function VaultScreen() {
  const texts = useTexts().vault;
  const [isAsking, setIsAsking] = useState(false);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const { status } = state.value;
  return (
    <div className={styles['screen']}>
      <div>
        <h1 className={styles['title']}>{texts.title}</h1>
        <p className={styles['help']}>{texts.help}</p>
      </div>
      {/* The key lets every state come in softly. */}
      <GlassPanel key={status} className={styles['panel']}>
        <VaultPanel
          status={status}
          onStartOver={() => {
            setIsAsking(true);
          }}
        />
      </GlassPanel>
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
