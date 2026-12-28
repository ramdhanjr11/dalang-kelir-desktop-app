import { z } from 'zod';

export const daySchema = z.iso.date();

/** Stands in for a project for work that belongs to none. */
export const OTHER_WORK = 'other';

/** In the order of the report. */
export const reportStatuses = ['done', 'running', 'needs_you', 'todo'] as const;
export type ReportStatus = (typeof reportStatuses)[number];

export interface ReportLine {
  id: string;
  status: ReportStatus;
  text: string;
  steps?: { done: number; total: number };
}

export interface ReportGroup {
  projectId: string;
  /** Missing for work that belongs to no project. */
  name?: string;
  lines: ReportLine[];
}

/** What happened on one day, across all projects. Every status and number comes from the log. */
export interface Report {
  day: string;
  /** The first day anything was saved. */
  firstDay: string;
  groups: ReportGroup[];
  /** How many lines the user left out. */
  leftOut: number;
}
