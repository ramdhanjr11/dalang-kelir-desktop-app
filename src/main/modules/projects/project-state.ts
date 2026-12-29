import type { Project } from '../../../shared/board';
import type { AppEvent } from '../../../shared/events';
import type { UnreadableEvent } from '../../platform/event-log';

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
  readonly archived = new Set<string>();
  /** Where the agents of a project run. */
  readonly homes = new Map<string, Home>();

  reset(): void {
    this.projects.clear();
    this.pinned.clear();
    this.archived.clear();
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
    if (type === 'project.renamed' || type === 'project.folder_changed') {
      this.#change(projectId, payload);
    }
    if (type === 'project.archived') {
      if (payload.isArchived) this.archived.add(projectId);
      else this.archived.delete(projectId);
    }
    if (type === 'project.taken') this.#take(projectId, deviceId, payload.folder);
    if (type !== 'project.pinned') return;
    if (payload.isPinned) this.pinned.add(projectId);
    else this.pinned.delete(projectId);
  };

  /** Two computers must never both run a project, so somebody has to take it again. */
  readonly skip = ({ type, projectId, deviceId }: UnreadableEvent): void => {
    if (type !== 'project.released' && type !== 'project.taken') return;
    this.homes.set(projectId, { computerId: deviceId, isReleased: true, sent: [] });
  };

  #change(projectId: string, change: Partial<Project>): void {
    const project = this.projects.get(projectId);
    if (project) this.projects.set(projectId, { ...project, ...change });
  }

  #take(projectId: string, computerId: string, folder: string): void {
    if (!this.projects.has(projectId)) return;
    this.#change(projectId, { folder });
    this.homes.set(projectId, { computerId, isReleased: false, sent: [] });
  }
}
