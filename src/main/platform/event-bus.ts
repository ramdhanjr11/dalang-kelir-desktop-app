import type { AppEvent, NewEvent } from '../../shared/events';
import type { EventLog } from './event-log';

export interface EventBus {
  /** Saves the events, then updates everything that follows them. */
  record: (...events: NewEvent[]) => void;
  /** Hands over every saved event and then each new one. Used to build what the app shows. */
  follow: (apply: (event: AppEvent) => void) => void;
  /** Tells that something new was saved. */
  onRecorded: (listener: (events: readonly AppEvent[]) => void) => void;
}

export function createEventBus(log: EventLog): EventBus {
  const followers: ((event: AppEvent) => void)[] = [];
  const listeners: ((events: readonly AppEvent[]) => void)[] = [];
  return {
    record: (...events) => {
      const saved = log.append(events);
      saved.forEach((event) => {
        followers.forEach((apply) => {
          apply(event);
        });
      });
      listeners.forEach((listener) => {
        listener(saved);
      });
    },
    follow: (apply) => {
      log.readAll().forEach(apply);
      followers.push(apply);
    },
    onRecorded: (listener) => {
      listeners.push(listener);
    },
  };
}
