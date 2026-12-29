import type { AppEvent } from '../../../../shared/events';

/** Remembers which session and model belong to a task, so an agent can go on where it stopped. */
export class SessionHistory {
  readonly #sessions = new Map<string, { projectId: string; id: string }>();
  readonly #models = new Map<string, string>();

  find(taskId: string): string | undefined {
    return this.#sessions.get(taskId)?.id;
  }

  /** The model the user chose for this task, instead of the one in the rules. */
  findModel(taskId: string): string | undefined {
    return this.#models.get(taskId);
  }

  reset(): void {
    this.#sessions.clear();
    this.#models.clear();
  }

  readonly apply = ({ type, projectId, payload }: AppEvent): void => {
    if (type === 'agent.session_started') {
      this.#sessions.set(payload.taskId, { projectId, id: payload.sessionId });
    }
    // A session is a file on the computer that started it.
    if (type === 'project.taken') {
      this.#sessions.forEach((session, taskId) => {
        if (session.projectId === projectId) this.#sessions.delete(taskId);
      });
    }
    if (type === 'agent.stopped' && payload.stop.failure === 'history_missing') {
      this.#sessions.delete(payload.taskId);
    }
    if (type === 'agent.handed_over') {
      this.#sessions.delete(payload.taskId);
      this.#models.set(payload.taskId, payload.model);
    }
  };
}
