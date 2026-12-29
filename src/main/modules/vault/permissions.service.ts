import {
  allowedLevels,
  type ActionKind,
  type PermissionLevel,
  type Permissions,
} from '../../../shared/permission';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';

export interface PermissionService {
  read: (projectId: string) => Permissions;
  set: (projectId: string, action: ActionKind, level: PermissionLevel) => void;
}

// No rule means no.
const nothing: Permissions = { push: 'deny', command: 'deny', delete: 'deny' };

/** What agents may do, separately for every project. */
export function createPermissionService(bus: EventBus): PermissionService {
  const projects = new Map<string, Permissions>();
  const read = (projectId: string) => projects.get(projectId) ?? nothing;
  bus.follow({
    apply: ({ type, projectId, payload }) => {
      if (type !== 'permission.set') return;
      const { action, level } = payload;
      // A stored level that is no longer allowed counts as no rule.
      const checked = allowedLevels[action].includes(level) ? level : 'deny';
      projects.set(projectId, { ...read(projectId), [action]: checked });
    },
    reset: () => {
      projects.clear();
    },
    skip: ({ type, projectId }) => {
      if (type.startsWith('permission.')) projects.delete(projectId);
    },
  });
  return {
    read,
    set: (projectId, action, level) => {
      if (!allowedLevels[action].includes(level)) throw new Refusal('not_allowed');
      bus.record({ type: 'permission.set', version: 1, projectId, payload: { action, level } });
    },
  };
}
