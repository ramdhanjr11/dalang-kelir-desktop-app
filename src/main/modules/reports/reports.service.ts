import { randomUUID } from 'node:crypto';
import type { NewEvent } from '../../../shared/events';
import { OTHER_WORK, type Report, type ReportGroup } from '../../../shared/report';
import type { EventBus } from '../../platform/event-bus';
import type { ProjectService } from '../projects';
import type { ReportLanguage } from '../../../shared/report-text';
import type { DayFacts } from './report-instructions';
import { ReportTexts } from './report-texts';
import { ReportLines } from './report-lines';

export interface ReportsService {
  read: (day: string, language?: ReportLanguage) => Report;
  /** Everything that was saved about one project on that day. */
  readFacts: (projectId: string, day: string) => DayFacts;
  edit: (text: { projectId: string; day: string; language: ReportLanguage; text: string }) => void;
  /** Adds something the user did without the app. */
  addWork: (work: { projectId: string; day: string; text: string }) => void;
  leaveOut: (line: { projectId: string; day: string; lineId: string }) => void;
  /** Shows every line of the day again. */
  restore: (day: string) => void;
}

const listGroups = (projects: ProjectService): Omit<ReportGroup, 'lines'>[] => [
  ...projects.listAll().map(({ id, name }) => ({ projectId: id, name })),
  { projectId: OTHER_WORK },
];

const createLeftOut = (projectId: string, day: string, lineId: string): NewEvent => ({
  type: 'report.line_left_out',
  version: 1,
  projectId,
  payload: { day, lineId },
});

const createRestored = (day: string): NewEvent => ({
  type: 'report.restored',
  version: 1,
  projectId: OTHER_WORK,
  payload: { day },
});

export function createReportsService(bus: EventBus, projects: ProjectService): ReportsService {
  const days = new ReportLines(bus);
  const texts = new ReportTexts();
  bus.follow(texts);

  return {
    read: (day, language = 'en') => {
      const all = listGroups(projects).map((group) => {
        const written = texts.find({ ...group, day, language });
        const { lines, leftOut } = days.list(group.projectId, day);
        return { leftOut, group: { ...group, lines, ...(written && { written }) } };
      });
      return {
        day,
        firstDay: days.firstDay ?? day,
        groups: all.map(({ group }) => group).filter(({ lines }) => lines.length > 0),
        leftOut: all.reduce((sum, { leftOut }) => sum + leftOut, 0),
      };
    },
    readFacts: (projectId, day) => ({
      project: projects.get(projectId).name,
      day,
      ...days.listFacts(projectId, day),
    }),
    edit: ({ projectId, ...payload }) => {
      projects.get(projectId);
      bus.record({ type: 'report.edited', version: 1, projectId, payload });
    },
    addWork: ({ projectId, day, text }) => {
      if (projectId !== OTHER_WORK) projects.get(projectId);
      const payload = { workId: randomUUID(), day, text };
      bus.record({ type: 'report.work_added', version: 1, projectId, payload });
    },
    leaveOut: ({ projectId, day, lineId }) => {
      bus.record(createLeftOut(projectId, day, lineId));
    },
    restore: (day) => {
      bus.record(createRestored(day));
    },
  };
}
