import type { Project } from '../../../shared/board';
import type { AppEvent } from '../../../shared/events';

/** Every project with where it runs, built from the event log. */
export class ProjectState {
  readonly projects = new Map<string, Project>();
  /** In the order in which they were pinned. */
  readonly pinned = new Set<string>();
  /** The computer where the agents of a project run. */
  readonly homes = new Map<string, string>();

  reset(): void {
    this.projects.clear();
    this.pinned.clear();
    this.homes.clear();
  }

  readonly apply = ({ type, projectId, deviceId, payload }: AppEvent): void => {
    // The same backup can be opened on two computers. The first one keeps the project.
    if (type === 'project.added' && !this.projects.has(projectId)) {
      this.projects.set(projectId, { id: projectId, ...payload });
      this.homes.set(projectId, deviceId);
    }
    if (type !== 'project.pinned') return;
    if (payload.isPinned) this.pinned.add(projectId);
    else this.pinned.delete(projectId);
  };
}
