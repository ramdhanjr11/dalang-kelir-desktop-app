import type { Project } from '../../../shared/board';
import type { AppEvent } from '../../../shared/events';

export interface Home {
  computerId: string;
  isReleased: boolean;
  /** The tasks whose work was pushed for the move. */
  sent: string[];
}

/** Every project with where it runs, built from the event log. */
export class ProjectState {
  readonly projects = new Map<string, Project>();
  /** In the order in which they were pinned. */
  readonly pinned = new Set<string>();
  /** Where the agents of a project run. */
  readonly homes = new Map<string, Home>();

  reset(): void {
    this.projects.clear();
    this.pinned.clear();
    this.homes.clear();
  }

  readonly apply = ({ type, projectId, deviceId, payload }: AppEvent): void => {
    // The same backup can be opened on two computers. The first one keeps the project.
    if (type === 'project.added' && !this.projects.has(projectId)) {
      this.projects.set(projectId, { id: projectId, ...payload });
      this.homes.set(projectId, { computerId: deviceId, isReleased: false, sent: [] });
    }
    if (type === 'project.released') {
      this.homes.set(projectId, { computerId: deviceId, isReleased: true, sent: payload.sent });
    }
    if (type === 'project.taken') this.#take(projectId, deviceId, payload.folder);
    if (type !== 'project.pinned') return;
    if (payload.isPinned) this.pinned.add(projectId);
    else this.pinned.delete(projectId);
  };

  #take(projectId: string, computerId: string, folder: string): void {
    const project = this.projects.get(projectId);
    if (!project) return;
    this.projects.set(projectId, { ...project, folder });
    this.homes.set(projectId, { computerId, isReleased: false, sent: [] });
  }
}
