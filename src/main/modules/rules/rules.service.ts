import { defaultRules, type Rules } from '../../../shared/rules';
import type { EventBus } from '../../platform/event-bus';

export interface RulesService {
  read: (projectId: string) => Rules;
  set: (projectId: string, rules: Rules) => void;
}

/** How Dalang runs a project. Every project has its own rules. */
export function createRulesService(bus: EventBus): RulesService {
  const projects = new Map<string, Rules>();
  bus.follow({
    apply: ({ type, projectId, payload }) => {
      if (type === 'rules.set') projects.set(projectId, payload.rules);
    },
    reset: () => {
      projects.clear();
    },
  });
  return {
    read: (projectId) => projects.get(projectId) ?? defaultRules,
    set: (projectId, rules) => {
      bus.record({ type: 'rules.set', version: 1, projectId, payload: { rules } });
    },
  };
}
