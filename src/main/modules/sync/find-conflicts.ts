import type { AppEvent, NewEvent } from '../../../shared/events';

type About = Extract<NewEvent, { type: 'conflict.found' }>['payload']['about'];

interface Change {
  /** Two changes of the same place cannot both count. */
  place: string;
  about: About;
  value: string;
  taskId?: string;
  event: AppEvent;
}

function readChange(event: AppEvent): Change[] {
  const { type, projectId, payload } = event;
  const create = (about: About, value: unknown, detail = ''): Change => {
    const place = [projectId, about, detail].join(' ');
    return { place, about, value: JSON.stringify(value), event };
  };
  switch (type) {
    case 'task.prioritized': {
      const { taskId, priority } = payload;
      return [{ ...create('priority', priority, taskId), taskId }];
    }
    case 'rules.set':
      return [create('rules', payload.rules)];
    case 'permission.set':
      return [create('permissions', payload.level, payload.action)];
    case 'account.level_set':
      return [create('permissions', payload.level, `${payload.accountId} ${payload.action}`)];
    default:
      return [];
  }
}

const findLast = (events: readonly AppEvent[]) =>
  new Map(events.flatMap(readChange).map((change) => [change.place, change]));

/** Finds what was changed here and elsewhere, before either side knew of the other change. */
export function findConflicts(own: readonly AppEvent[], others: readonly AppEvent[]): NewEvent[] {
  const ownChanges = findLast(own);
  const found = [...findLast(others).values()].flatMap((theirs): NewEvent[] => {
    const mine = ownChanges.get(theirs.place);
    if (!mine || mine.value === theirs.value) return [];
    const { event, about, taskId } = mine.event.id > theirs.event.id ? mine : theirs;
    const payload = { about, usedFrom: event.deviceId, ...(taskId && { taskId }) };
    return [{ type: 'conflict.found', version: 1, projectId: event.projectId, payload }];
  });
  // Several permissions of one project are one thing to look at.
  return found.filter(
    (one, index) =>
      found.findIndex((other) => JSON.stringify(other) === JSON.stringify(one)) === index,
  );
}
