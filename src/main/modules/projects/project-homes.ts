import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import type { Home, ProjectState } from './project-state';

interface HomeDependencies {
  bus: EventBus;
  state: ProjectState;
  /** Whether this computer knows what the others did until just now. */
  isCurrent: () => boolean;
}

export interface ProjectHomes {
  /** The computer where the agents of this project run. */
  findHome: (projectId: string) => Home & { isHere: boolean };
  /** Refuses what only works where the files are. */
  checkHere: (projectId: string) => void;
  /** Whether agents may start. Not while another computer may have taken the project. */
  canRun: (projectId: string) => boolean;
  checkCanRun: (projectId: string) => void;
  /** Nothing starts while the project gets ready to move. */
  setMoving: (projectId: string, isMoving: boolean) => void;
  release: (projectId: string, sent: string[]) => void;
  take: (projectId: string, folder: string) => void;
}

/** Makes sure that the agents of a project run on only one computer. */
export function createProjectHomes({ bus, state, isCurrent }: HomeDependencies): ProjectHomes {
  const moving = new Set<string>();
  const { deviceId } = bus.saved;
  const isAtRest = (id: string) => moving.has(id) || state.archived.has(id);
  const findHome = (projectId: string) => {
    const home = state.homes.get(projectId) ?? {
      computerId: deviceId,
      isReleased: false,
      sent: [],
    };
    return { ...home, isHere: home.computerId === deviceId && !home.isReleased };
  };
  const checkHere = (projectId: string) => {
    if (!findHome(projectId).isHere) throw new Refusal('other_computer');
  };
  return {
    findHome,
    checkHere,
    canRun: (projectId) => findHome(projectId).isHere && !isAtRest(projectId) && isCurrent(),
    checkCanRun: (projectId) => {
      checkHere(projectId);
      if (isAtRest(projectId)) throw new Refusal('not_allowed');
      if (!isCurrent()) throw new Refusal('sync_first');
    },
    setMoving: (projectId, isMoving) => {
      if (isMoving) moving.add(projectId);
      else moving.delete(projectId);
    },
    release: (projectId, sent) => {
      checkHere(projectId);
      bus.record({ type: 'project.released', version: 1, projectId, payload: { sent } });
    },
    take: (projectId, folder) => {
      if (findHome(projectId).isHere) throw new Refusal('not_allowed');
      bus.record({ type: 'project.taken', version: 1, projectId, payload: { folder } });
    },
  };
}
