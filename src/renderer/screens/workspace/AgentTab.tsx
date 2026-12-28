import { useCallback } from 'react';
import type { Task } from '../../../shared/board';
import { useLoaded } from '../../app/use-loaded';
import { joinClasses } from '../../components/join-classes';
import { LoadMessage } from '../../components/LoadMessage';
import { Select } from '../../components/Select';
import { useTexts } from '../../i18n/language';
import { AgentSummary } from '../agent/AgentSummary';
import { ChangesView } from '../agent/ChangesView';
import { FactsPanel } from '../agent/FactsPanel';
import { StepsPanel } from '../agent/StepsPanel';
import styles from './SidePanel.module.css';

interface AgentTabProps {
  projectId: string;
  taskId: string;
  view: 'agent' | 'changes';
  /** The tasks to choose from. */
  active: Task[];
  onChoose: (taskId: string) => void;
  onOpenWork: () => void;
}

export function AgentTab(props: AgentTabProps) {
  const { projectId, taskId, view, active, onChoose, onOpenWork } = props;
  const texts = useTexts().workspace;
  const load = useCallback(() => window.dalang.getWork({ projectId, taskId }), [projectId, taskId]);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const work = state.value;
  // The task stays here when it is done, until another one is chosen.
  const others = active.filter(({ id }) => id !== taskId);

  return (
    <div className={joinClasses(styles['body'], styles['agent'])}>
      {others.length > 0 && (
        <Select
          label={texts.task}
          value={taskId}
          onChange={onChoose}
          options={[work.task, ...others].map(({ id, title }) => ({ value: id, text: title }))}
        />
      )}
      {view === 'agent' ? (
        <>
          <AgentSummary projectId={projectId} task={work.task} onOpenWork={onOpenWork} />
          <StepsPanel work={work} />
          <FactsPanel work={work} />
        </>
      ) : (
        <ChangesView projectId={projectId} taskId={taskId} />
      )}
    </div>
  );
}
