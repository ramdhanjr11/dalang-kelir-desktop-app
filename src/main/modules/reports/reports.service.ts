import { randomUUID } from 'node:crypto';
import { dayOf } from '../../../shared/day';
import type { NewEvent } from '../../../shared/events';
import {
  OTHER_WORK,
  reportStatuses,
  type Report,
  type ReportGroup,
  type ReportLine,
} from '../../../shared/report';
import type { EventBus } from '../../platform/event-bus';
import type { ProjectService } from '../projects';
import { ReportEdits } from './report-edits';
import { TaskDays } from './task-days';

export interface ReportsService {
  read: (day: string) => Report;
  /** Adds something the user did without the app. */
  addWork: (work: { projectId: string; day: string; text: string }) => void;
  leaveOut: (line: { projectId: string; day: string; lineId: string }) => void;
  /** Shows every line of the day again. */
  restore: (day: string) => void;
}

const byStatus = (one: ReportLine, two: ReportLine) =>
  reportStatuses.indexOf(one.status) - reportStatuses.indexOf(two.status);

const listGroups = (projects: ProjectService): Omit<ReportGroup, 'lines'>[] => [
  ...projects.list().map(({ id, name }) => ({ projectId: id, name })),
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
  const tasks = new TaskDays();
  const edits = new ReportEdits();
  let firstDay: string | undefined;
  bus.follow((event) => {
    firstDay ??= dayOf(event.createdAt);
    tasks.apply(event);
    edits.apply(event);
  });

  const read = (day: string): Report => {
    let leftOut = 0;
    const groups = listGroups(projects).map((group) => {
      const { projectId } = group;
      const all = [...edits.listOwnWork(projectId, day), ...tasks.list(projectId, day)];
      const lines = all.filter(({ id }) => !edits.isLeftOut(day, id)).sort(byStatus);
      leftOut += all.length - lines.length;
      return { ...group, lines };
    });
    return {
      day,
      firstDay: firstDay ?? day,
      groups: groups.filter(({ lines }) => lines.length > 0),
      leftOut,
    };
  };
  return {
    read,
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
