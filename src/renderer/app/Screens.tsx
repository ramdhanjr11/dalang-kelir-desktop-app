import { useState } from 'react';
import { LoadMessage } from '../components/LoadMessage';
import { AgentScreen } from '../screens/agent/AgentScreen';
import { BoardScreen } from '../screens/board/BoardScreen';
import { WelcomeScreen } from '../screens/welcome/WelcomeScreen';
import type { ProjectsState } from './use-projects';

/** Give it the project as key, so every project starts fresh on its Board. */
export function Screens({ state }: { state: ProjectsState }) {
  const { status, projects, current, open, refresh } = state;
  const [view, setView] = useState<'chat' | 'board'>('board');
  const [workOf, setWorkOf] = useState<string>();
  if (status !== 'ready') return <LoadMessage status={status} onRetry={refresh} />;
  if (!current) return <WelcomeScreen onCreated={open} />;
  if (workOf) {
    return (
      <AgentScreen
        projectId={current.id}
        taskId={workOf}
        onLeave={(next) => {
          if (next) setView(next);
          setWorkOf(undefined);
        }}
      />
    );
  }
  return (
    <BoardScreen
      projectId={current.id}
      view={view}
      onView={setView}
      onOpenWork={setWorkOf}
      isAnyoneWorking={projects.some(
        ({ running, needsYou, isDalangThinking }) => running + needsYou > 0 || isDalangThinking,
      )}
    />
  );
}
