import { useState } from 'react';
import { LoadMessage } from '../components/LoadMessage';
import { AgentScreen } from '../screens/agent/AgentScreen';
import { BoardScreen } from '../screens/board/BoardScreen';
import { WelcomeScreen } from '../screens/welcome/WelcomeScreen';
import { useLoaded } from './use-loaded';

const loadProjects = () => window.dalang.listProjects();

export function Screens() {
  const { state, refresh } = useLoaded(loadProjects);
  const [view, setView] = useState<'chat' | 'board'>('board');
  const [workOf, setWorkOf] = useState<string>();
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const [project] = state.value;
  if (!project) return <WelcomeScreen />;
  if (workOf) {
    return (
      <AgentScreen
        projectId={project.id}
        taskId={workOf}
        onLeave={(next) => {
          if (next) setView(next);
          setWorkOf(undefined);
        }}
      />
    );
  }
  return <BoardScreen projectId={project.id} view={view} onView={setView} onOpenWork={setWorkOf} />;
}
