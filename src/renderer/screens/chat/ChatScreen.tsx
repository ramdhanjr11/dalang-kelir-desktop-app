import { useCallback } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { GlassPanel } from '../../components/GlassPanel';
import { LoadMessage } from '../../components/LoadMessage';
import styles from './ChatScreen.module.css';
import { Composer } from './Composer';
import { Messages } from './Messages';
import { useDraft } from './use-draft';

export function ChatScreen({ projectId }: { projectId: string }) {
  const load = useCallback(() => window.dalang.getChat({ projectId }), [projectId]);
  const { state, refresh } = useLoaded(load);
  const draft = useDraft(projectId, state.status === 'ready' ? state.value : undefined);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  return (
    <GlassPanel className={styles['chat']}>
      <Messages chat={state.value} draft={draft} />
      <Composer
        projectId={projectId}
        isThinking={state.value.isThinking}
        contextPercent={state.value.contextPercent}
      />
    </GlassPanel>
  );
}
