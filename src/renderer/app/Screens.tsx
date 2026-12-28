import { LoadMessage } from '../components/LoadMessage';
import { BoardScreen } from '../screens/board/BoardScreen';
import { WelcomeScreen } from '../screens/welcome/WelcomeScreen';
import { useLoaded } from './use-loaded';

const loadProjects = () => window.dalang.listProjects();

export function Screens() {
  const { state, refresh } = useLoaded(loadProjects);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const [project] = state.value;
  return project ? <BoardScreen projectId={project.id} /> : <WelcomeScreen />;
}
