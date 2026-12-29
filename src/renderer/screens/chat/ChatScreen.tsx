import { useCallback } from 'react';
import type { Elsewhere, Project } from '../../../shared/board';
import { useLoaded } from '../../app/use-loaded';
import { GlassPanel } from '../../components/GlassPanel';
import { LoadMessage } from '../../components/LoadMessage';
import { useTexts } from '../../i18n/language';
import styles from './ChatScreen.module.css';
import { MoveButton } from '../computers/MoveButton';
import { Composer } from './Composer';
import { Messages } from './Messages';
import { TerminalNote } from './TerminalNote';
import { useDraft } from './use-draft';
import { useOlder } from './use-older';
import type { ChatActions } from './use-slash';

interface ChatScreenProps {
  project: Project;
  /** Missing if the agents run here. */
  elsewhere?: Elsewhere | undefined;
  actions: ChatActions;
}

export function ChatScreen({ project, elsewhere, actions }: ChatScreenProps) {
  const { id: projectId } = project;
  const texts = useTexts().computers;
  const { limit, showOlder } = useOlder();
  const load = useCallback(() => window.dalang.getChat({ projectId, limit }), [projectId, limit]);
  const { state, refresh } = useLoaded(load);
  const draft = useDraft(projectId, state.status === 'ready' ? state.value : undefined);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const { isThinking, isInTerminal, contextPercent } = state.value;
  return (
    <GlassPanel className={styles['chat']}>
      <Messages chat={state.value} draft={draft} onOlder={showOlder} />
      {isInTerminal && <TerminalNote projectId={projectId} />}
      {elsewhere && (
        <div className={styles['elsewhere']}>
          <p>{elsewhere.isReleased ? texts.runsNowhere : texts.runsOn(elsewhere.computer)}</p>
          <MoveButton project={project} elsewhere={elsewhere} />
        </div>
      )}
      {!isInTerminal && !elsewhere && (
        <Composer
          projectId={projectId}
          isThinking={isThinking}
          contextPercent={contextPercent}
          actions={actions}
        />
      )}
    </GlassPanel>
  );
}
