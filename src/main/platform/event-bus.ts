import type { AppEvent, NewEvent } from '../../shared/events';
import type { EventLog } from './event-log';

/** Something that the app shows, built from the events. */
export interface EventView {
  apply: (event: AppEvent) => void;
  /**
   * Forgets everything. Events of another computer can belong between earlier ones, and then
   * all of them come again in the right order.
   */
  reset: () => void;
}

export interface EventBus {
  /** The part of the log that other computers get. */
  readonly saved: Pick<EventLog, 'deviceId' | 'count' | 'readPart'>;
  /** Saves the events, then updates everything that follows them. */
  record: (...events: NewEvent[]) => void;
  /** Hands over every saved event and then each new one. */
  follow: (view: EventView) => void;
  /** Tells that something new was saved on this computer. */
  onRecorded: (listener: (events: readonly AppEvent[]) => void) => void;
  /** Adds events of other computers. Nothing here acts on them, it only shows them. */
  merge: (events: readonly AppEvent[]) => void;
  /** Tells that events of other computers were added. */
  onMerged: (listener: () => void) => void;
}

function applyAll(views: EventView[], events: readonly AppEvent[]): void {
  events.forEach((event) => {
    views.forEach((view) => {
      view.apply(event);
    });
  });
}

function resetAll(views: EventView[]): void {
  views.forEach((view) => {
    view.reset();
  });
}

/**
 * Reads the whole log once for everything that starts to follow it at the same moment, and then
 * lets go of it. It is long, and every event in it is checked.
 */
function createFirstReading(log: EventLog) {
  let events: readonly AppEvent[] | undefined;
  const forget = () => {
    events = undefined;
  };
  const read = () => {
    if (!events) queueMicrotask(forget);
    events ??= log.readAll();
    return events;
  };
  return { read, forget };
}

export function createEventBus(log: EventLog): EventBus {
  const views: EventView[] = [];
  const firstReading = createFirstReading(log);
  const recordListeners: ((events: readonly AppEvent[]) => void)[] = [];
  const mergeListeners: (() => void)[] = [];
  return {
    saved: log,
    record: (...events) => {
      firstReading.forget();
      const saved = log.append(events);
      applyAll(views, saved);
      recordListeners.forEach((listener) => {
        listener(saved);
      });
    },
    follow: (view) => {
      applyAll([view], firstReading.read());
      views.push(view);
    },
    onRecorded: (listener) => {
      recordListeners.push(listener);
    },
    merge: (events) => {
      firstReading.forget();
      const { added, areLast } = log.merge(events);
      if (added.length === 0) return;
      if (!areLast) resetAll(views);
      applyAll(views, areLast ? added : log.readAll());
      mergeListeners.forEach((listener) => {
        listener();
      });
    },
    onMerged: (listener) => {
      mergeListeners.push(listener);
    },
  };
}
