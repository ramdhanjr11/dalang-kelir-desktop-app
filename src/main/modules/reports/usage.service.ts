import { dayOf, moveDay } from '../../../shared/day';
import type { Amounts, Period, ProjectUsage } from '../../../shared/usage';
import type { EventBus } from '../../platform/event-bus';
import type { ProjectService } from '../projects';
import type { RulesService, Spending } from '../rules';

interface UsageDependencies {
  bus: EventBus;
  projects: ProjectService;
  rules: RulesService;
  spending: Spending;
}

export interface UsageService {
  read: (period: Period) => ProjectUsage[];
}

const addUp = (days: Amounts[]): Amounts => ({
  costUsd: days.reduce((sum, { costUsd }) => sum + costUsd, 0),
  finished: days.reduce((sum, { finished }) => sum + finished, 0),
});

function listLastDays(count: number): string[] {
  const days = [dayOf(new Date())];
  while (days.length < count) days.unshift(moveDay(days[0] ?? '', -1));
  return days;
}

/** What agents cost and finished on every day. */
export function createUsageService(dependencies: UsageDependencies): UsageService {
  const { bus, projects, rules, spending } = dependencies;
  const finished = new Map<string, number>();
  bus.follow({
    apply: ({ type, projectId, createdAt, payload }) => {
      if (type !== 'task.moved' || payload.to !== 'done') return;
      const key = `${projectId} ${dayOf(createdAt)}`;
      finished.set(key, (finished.get(key) ?? 0) + 1);
    },
    reset: () => {
      finished.clear();
    },
  });

  return {
    read: (period) => {
      const count = Number(period);
      const dates = listLastDays(count * 2);
      return projects.listAll().map(({ id: projectId, name }) => {
        const days = dates.map((day) => ({
          day,
          costUsd: spending.read(projectId, day),
          finished: finished.get(`${projectId} ${day}`) ?? 0,
        }));
        const { dailyLimitUsd } = rules.read(projectId);
        const before = addUp(days.slice(0, count));
        return { projectId, name, dailyLimitUsd, days: days.slice(count), before };
      });
    },
  };
}
