import { z } from 'zod';
import type { AgentFailure } from './agent';
import type { WrittenReport } from './report-text';

export const daySchema = z.iso.date();

/** Stands in for a project for work that belongs to none. */
export const OTHER_WORK = 'other';

/** In the order of the report. */
export const reportStatuses = ['done', 'running', 'needs_you', 'todo'] as const;
export type ReportStatus = (typeof reportStatuses)[number];

/** How long one of the two lines of an explanation may be. */
export const REPORT_LINE = 80;

/** At most two lines. The app adds its own words in the language in use. */
export type Explanation =
  | { kind: 'text'; lines: string[] }
  | { kind: 'progress'; finished?: string; current?: string }
  | { kind: 'failure'; failure: AgentFailure };

export interface ReportLine {
  id: string;
  status: ReportStatus;
  text: string;
  steps?: { done: number; total: number };
  explanation?: Explanation;
}

export interface ReportGroup {
  projectId: string;
  /** Missing for work that belongs to no project. */
  name?: string;
  lines: ReportLine[];
  /** The complete text, if there is one in the language that was asked for. */
  written?: WrittenReport;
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
