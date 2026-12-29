import type { moveRequests } from '../../shared/move';
import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

const done = () => null;

export function createMoveHandlers({
  moves,
}: Dependencies): Pick<Handlers, keyof typeof moveRequests> {
  return {
    checkRelease: ({ projectId }) => moves.checkRelease(projectId),
    releaseProject: ({ projectId }) => moves.release(projectId).then(done),
    checkTake: ({ projectId }) => moves.checkTake(projectId),
    takeProject: ({ projectId, folder }) => moves.take(projectId, folder).then(done),
  };
}
