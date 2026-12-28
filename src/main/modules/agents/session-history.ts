import type { AppEvent } from '../../../shared/events';

/** Remembers which session belongs to a task, so an agent can go on where it stopped. */
export class SessionHistory {
  readonly #sessions = new Map<string, string>();

  find(taskId: string): string | undefined {
    return this.#sessions.get(taskId);
  }

  readonly apply = ({ type, payload }: AppEvent): void => {
    if (type === 'agent.session_started') this.#sessions.set(payload.taskId, payload.sessionId);
    if (type === 'agent.stopped' && payload.stop.failure === 'history_missing') {
      this.#sessions.delete(payload.taskId);
    }
  };
}
