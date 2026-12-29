import { z } from 'zod';
import type { AgentFailure } from './agent';
import { daySchema, REPORT_LINE } from './report';

/** The language that a report is written in. */
export const reportLanguageSchema = z.enum(['en', 'id']);
export type ReportLanguage = z.infer<typeof reportLanguageSchema>;

/** One point: a short title, and at most two lines that explain it. */
export const reportPointSchema = z.object({
  title: z.string().trim().min(1).max(REPORT_LINE),
  text: z
    .string()
    .trim()
    .min(1)
    .max(REPORT_LINE * 2),
});
export type ReportPoint = z.infer<typeof reportPointSchema>;

/** In the order of the report. */
export const reportSections = ['done', 'inProgress', 'next'] as const;

const points = z.array(reportPointSchema).max(20);
export const reportPointsSchema = z.object({ done: points, inProgress: points, next: points });
export type ReportPoints = z.infer<typeof reportPointsSchema>;

/** What Dalang wrote about one project, or what the user made of it. */
export type WrittenReport = ({ points: ReportPoints } | { text: string }) & {
  /** Own work that was added later, so it is not part of the text. */
  laterIds: string[];
};

const projectRef = z.object({ projectId: z.string().min(1) });
const reportRef = z.object({ day: daySchema, language: reportLanguageSchema });

const dayRef = z.object({ day: daySchema });
export const reportRequests = {
  getReport: reportRef,
  writeReport: reportRef.extend(projectRef.shape),
  /** An empty text brings back the simple list. */
  editReport: reportRef.extend({ ...projectRef.shape, text: z.string().trim().max(20_000) }),
  addReportWork: dayRef.extend({ ...projectRef.shape, text: z.string().trim().min(1).max(300) }),
  leaveOutOfReport: dayRef.extend({ ...projectRef.shape, lineId: z.string().min(1) }),
  restoreReport: dayRef,
};

/** Why Dalang could not write it. */
export interface WriteResult {
  failure?: AgentFailure;
}
