import { isDeepStrictEqual } from 'node:util';
import type { BackupChange, ProjectSettings } from '../../../shared/backup';
import { actionKindSchema } from '../../../shared/permission';

/** The items that the other list does not have. */
export const findMissing = <Item>(items: Item[], others: Item[]): Item[] =>
  items.filter((item) => !others.some((other) => isDeepStrictEqual(item, other)));

/** Everything that changes when the settings of a project are replaced. */
export function compareSettings(current: ProjectSettings, next: ProjectSettings): BackupChange[] {
  const permissions = actionKindSchema.options.flatMap((action): BackupChange[] => {
    const from = current.permissions[action];
    const to = next.permissions[action];
    return from === to ? [] : [{ kind: 'permission', action, from, to }];
  });
  const added = findMissing(next.repeats, current.repeats).length;
  const removed = findMissing(current.repeats, next.repeats).length;
  return [
    ...(isDeepStrictEqual(current.rules, next.rules) ? [] : [{ kind: 'rules' } as const]),
    ...permissions,
    ...(added + removed > 0 ? [{ kind: 'schedules', added, removed } as const] : []),
  ];
}
