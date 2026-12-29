import { useEffect } from 'react';
import type { ProjectSummary } from '../../../shared/project';
import type { SyncState } from '../../../shared/sync';
import { useLoaded } from '../../app/use-loaded';
import { Button } from '../../components/Button';
import { LoadMessage } from '../../components/LoadMessage';
import { useTexts } from '../../i18n/language';
import { ComputerList } from './ComputerList';
import styles from './ComputersScreen.module.css';
import { ConflictsPanel } from './ConflictsPanel';
import { KeyForm } from './KeyForm';
import { LeaveButton } from './LeaveButton';
import { ProjectsPanel } from './ProjectsPanel';
import { RecoveryKeyPanel } from './RecoveryKeyPanel';
import { SetUpPanel } from './SetUpPanel';
import { ShareKeysPanel } from './ShareKeysPanel';
import { SignedOutPanel } from './SignedOutPanel';
import { StatePanel } from './StatePanel';

const load = () => window.dalang.getSync();
const check = () => void window.dalang.checkSync();

function KeyChangedPanel() {
  const texts = useTexts().computers;
  return (
    <StatePanel title={texts.keyChanged} help={texts.keyChangedHelp}>
      <KeyForm
        label={texts.recoveryKey}
        help={texts.recoveryKeyHelp}
        missing={texts.recoveryKeyMissing}
        submitText={texts.useKey}
        onSubmit={(recoveryKey) => window.dalang.enterNewKey({ recoveryKey })}
      >
        <LeaveButton />
      </KeyForm>
    </StatePanel>
  );
}

interface ComputersScreenProps {
  projects: ProjectSummary[];
  onOpenVault: () => void;
}

function SyncPanel({ sync, projects, onOpenVault }: ComputersScreenProps & { sync: SyncState }) {
  const { computers: texts, tryAgain } = useTexts();
  const { status, computers } = sync;
  if (status === 'off') return <SetUpPanel />;
  if (status === 'signed_out') return <SignedOutPanel />;
  if (status === 'key_changed') return <KeyChangedPanel />;
  if (status === 'checking') return <StatePanel title={texts.checking} />;
  if (status === 'ready' || status === 'outdated') {
    return (
      <div className={styles['columns']}>
        <div className={styles['screen']}>
          {status === 'outdated' && <StatePanel title={texts.outdated} help={texts.outdatedHelp} />}
          <ComputerList computers={computers} syncedAt={sync.syncedAt} onSync={check} />
          <ProjectsPanel projects={projects} />
        </div>
        <div className={styles['screen']}>
          <RecoveryKeyPanel />
          <ShareKeysPanel isOn={sync.sharesKeys === true} />
        </div>
      </div>
    );
  }
  if (status === 'locked') {
    return (
      <StatePanel title={texts.locked} help={texts.lockedHelp}>
        <div className={styles['actions']}>
          <Button variant="primary" onClick={onOpenVault}>
            {texts.openVault}
          </Button>
        </div>
      </StatePanel>
    );
  }
  const isMissing = status === 'missing';
  return (
    <StatePanel
      title={isMissing ? texts.missing : texts.offline}
      help={isMissing ? texts.missingHelp : texts.offlineHelp}
    >
      <div className={styles['actions']}>
        <Button variant="primary" onClick={check}>
          {tryAgain}
        </Button>
        <LeaveButton />
      </div>
    </StatePanel>
  );
}

export function ComputersScreen(props: ComputersScreenProps) {
  const texts = useTexts().computers;
  const { state, refresh } = useLoaded(load);
  useEffect(check, []);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  return (
    <div className={styles['screen']}>
      <div>
        <h1 className={styles['title']}>{texts.title}</h1>
        <p>{texts.help}</p>
      </div>
      <ConflictsPanel />
      <SyncPanel key={state.value.status} sync={state.value} {...props} />
    </div>
  );
}
