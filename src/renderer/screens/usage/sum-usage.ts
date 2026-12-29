import type { Amounts, ProjectUsage } from '../../../shared/usage';

export type DayAmounts = ProjectUsage['days'][number];

export const addUp = (list: Amounts[]): Amounts => ({
  costUsd: list.reduce((sum, { costUsd }) => sum + costUsd, 0),
  finished: list.reduce((sum, { finished }) => sum + finished, 0),
});

/** Several projects as one, day by day. */
export const joinDays = (usage: ProjectUsage[]): DayAmounts[] =>
  (usage[0]?.days ?? []).map(({ day }, index) => ({
    day,
    ...addUp(usage.flatMap(({ days }) => days[index] ?? [])),
  }));
