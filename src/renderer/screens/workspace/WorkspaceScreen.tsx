import { useCallback } from 'react';
import { useLoaded } from '../../app/use-loaded';
import type { Navigation } from '../../app/use-navigation';
import { LoadMessage } from '../../components/LoadMessage';
import { Workspace } from './Workspace';

interface WorkspaceScreenProps {
  projectId: string;
  navigation: Navigation;
}

export function WorkspaceScreen({ projectId, navigation }: WorkspaceScreenProps) {
  const load = useCallback(() => window.dalang.getBoard({ projectId }), [projectId]);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  return <Workspace board={state.value} navigation={navigation} />;
}
