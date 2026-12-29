import type { Plan } from '../../../shared/schedule';

/** What the form holds, whichever kind is chosen. */
export interface PlanFields {
  kind: Plan['kind'];
  taskId: string;
  afterTaskId: string;
  title: string;
  date: string;
  time: string;
  /** Joined by commas, as the option of a Select. */
  days: string;
}

type Problem = 'missing' | 'past' | 'sameTask';

/** The plan in the form, or what is wrong with it. */
export function readPlan(fields: PlanFields, now: Date): Plan | Problem {
  const { kind, taskId, afterTaskId, title, date, time, days } = fields;
  if (kind === 'after') {
    if (!taskId || !afterTaskId) return 'missing';
    return taskId === afterTaskId ? 'sameTask' : { kind, taskId, afterTaskId };
  }
  if (kind === 'repeat') {
    if (!title.trim() || !time) return 'missing';
    return { kind, title: title.trim(), description: '', time, days: days.split(',').map(Number) };
  }
  if (!taskId || !date || !time) return 'missing';
  const at = new Date(`${date}T${time}`);
  return at <= now ? 'past' : { kind, taskId, at: at.toISOString() };
}
