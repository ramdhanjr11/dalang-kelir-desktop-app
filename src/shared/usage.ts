import { z } from 'zod';

export const periods = ['7', '14', '30'] as const;
/** How many days, with today as the last one. */
export const periodSchema = z.enum(periods);
export type Period = z.infer<typeof periodSchema>;

export interface Amounts {
  /** An estimate of Claude Code, in dollars. */
  costUsd: number;
  finished: number;
}

export interface ProjectUsage {
  projectId: string;
  name: string;
  /** What the project may spend per day now. Null means no limit. */
  dailyLimitUsd: number | null;
  /** One for every day, oldest first. */
  days: (Amounts & { day: string })[];
  /** The same number of days before those. */
  before: Amounts;
}
