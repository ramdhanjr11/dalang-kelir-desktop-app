import type { Plan } from '../../../shared/schedule';

type RepeatPlan = Extract<Plan, { kind: 'repeat' }>;

/** The time of the plan on the day that is this many days away from `from`. */
function timeOn({ time }: RepeatPlan, from: Date, daysAway: number): Date {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const date = new Date(from);
  date.setDate(date.getDate() + daysAway);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

const week = [0, 1, 2, 3, 4, 5, 6, 7];

/** The newest time up to now, if there is one after `since`. Older ones no longer matter. */
export function findLastTime(plan: RepeatPlan, since: Date, now: Date): Date | undefined {
  return week
    .map((days) => timeOn(plan, now, -days))
    .find((time) => time <= now && time > since && plan.days.includes(time.getDay()));
}

export function findNextTime(plan: RepeatPlan, now: Date): Date | undefined {
  return week
    .map((days) => timeOn(plan, now, days))
    .find((time) => time > now && plan.days.includes(time.getDay()));
}
