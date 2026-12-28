import { useCallback } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { LoadMessage } from '../../components/LoadMessage';
import { PendingDecision } from '../board/PendingDecision';
import { AgentHeading } from './AgentHeading';
import styles from './AgentScreen.module.css';
import { FactsPanel } from './FactsPanel';
import { StepsPanel } from './StepsPanel';
import { WorkPanel } from './WorkPanel';

interface AgentScreenProps {
  projectId: string;
  taskId: string;
  /** Goes back, to another view if one is given. */
  onLeave: (view?: 'chat') => void;
}

export function AgentScreen({ projectId, taskId, onLeave }: AgentScreenProps) {
  const load = useCallback(() => window.dalang.getWork({ projectId, taskId }), [projectId, taskId]);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const work = state.value;
  const { task } = work;
  return (
    <div className={styles['screen']}>
      <AgentHeading projectId={projectId} work={work} onLeave={onLeave} />
      {task.pendingAction && (
        <PendingDecision
          key={task.pendingAction.id}
          projectId={projectId}
          task={task}
          action={task.pendingAction}
        />
      )}
      <div className={styles['columns']}>
        <div className={styles['side']}>
          <StepsPanel work={work} />
          <FactsPanel work={work} />
        </div>
        <WorkPanel projectId={projectId} work={work} onLeave={onLeave} />
      </div>
    </div>
  );
}
