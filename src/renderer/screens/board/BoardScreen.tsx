import { useCallback } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { LoadMessage } from '../../components/LoadMessage';
import { ReadyBoard, type BoardNavigation } from './ReadyBoard';

export function BoardScreen({ projectId, ...navigation }: { projectId: string } & BoardNavigation) {
  const load = useCallback(() => window.dalang.getBoard({ projectId }), [projectId]);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  return <ReadyBoard board={state.value} {...navigation} />;
}
