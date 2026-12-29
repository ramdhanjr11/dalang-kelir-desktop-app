import type { AppEvent } from '../../../shared/events';

export interface FoundConflict {
  projectId: string;
  about: 'priority' | 'rules' | 'permissions';
  taskId?: string | undefined;
  /** The name of the computer with the change that is in use. */
  usedFrom: string;
}

/** The names of all computers and the conflicts nobody has read yet, from the event log. */
export class SyncNotes {
  readonly #names = new Map<string, string>();
  #conflicts: FoundConflict[] = [];

  findName(computerId: string): string | undefined {
    return this.#names.get(computerId);
  }

  listConflicts(): FoundConflict[] {
    return this.#conflicts.map((conflict) => ({
      ...conflict,
      usedFrom: this.findName(conflict.usedFrom) ?? '?',
    }));
  }

  reset(): void {
    this.#names.clear();
    this.#conflicts = [];
  }

  readonly apply = ({ type, projectId, deviceId, payload }: AppEvent): void => {
    if (type === 'computer.named') this.#names.set(deviceId, payload.name);
    if (type === 'conflict.found') this.#conflicts.push({ projectId, ...payload });
    if (type === 'conflict.seen') this.#conflicts = [];
  };
}
