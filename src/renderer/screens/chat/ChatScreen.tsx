import { useCallback } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { GlassPanel } from '../../components/GlassPanel';
import { LoadMessage } from '../../components/LoadMessage';
import { useTexts } from '../../i18n/language';
import styles from './ChatScreen.module.css';
import { Composer } from './Composer';
import { Messages } from './Messages';
import { useDraft } from './use-draft';

interface ChatScreenProps {
  projectId: string;
  /** Another computer where the agents run. */
  runsOn?: string | undefined;
}

export function ChatScreen({ projectId, runsOn }: ChatScreenProps) {
  const texts = useTexts().computers;
  const load = useCallback(() => window.dalang.getChat({ projectId }), [projectId]);
  const { state, refresh } = useLoaded(load);
  const draft = useDraft(projectId, state.status === 'ready' ? state.value : undefined);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  return (
    <GlassPanel className={styles['chat']}>
      <Messages chat={state.value} draft={draft} />
      {runsOn ? (
        <p className={styles['elsewhere']}>{texts.runsOn(runsOn)}</p>
      ) : (
        <Composer
          projectId={projectId}
          isThinking={state.value.isThinking}
          contextPercent={state.value.contextPercent}
        />
      )}
    </GlassPanel>
  );
}
