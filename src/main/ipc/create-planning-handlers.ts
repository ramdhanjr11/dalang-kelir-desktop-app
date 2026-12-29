import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

function createScheduleHandlers({
  projects,
  schedules,
}: Dependencies): Pick<
  Handlers,
  'getSchedules' | 'addSchedule' | 'removeSchedule' | 'approveSchedule' | 'skipSchedule'
> {
  return {
    getSchedules: ({ projectId }) => schedules.read(projectId),
    addSchedule: ({ projectId, plan }) => {
      schedules.add(projects.get(projectId).id, plan);
      return null;
    },
    removeSchedule: ({ projectId, scheduleId }) => {
      schedules.remove(projectId, scheduleId);
      return null;
    },
    approveSchedule: async ({ projectId, scheduleId }) => {
      await schedules.approve(projectId, scheduleId);
      return null;
    },
    skipSchedule: ({ projectId, scheduleId }) => {
      schedules.skip(projectId, scheduleId);
      return null;
    },
  };
}

function createReportHandlers({
  reports,
  reportWriter,
  copyText,
}: Dependencies): Pick<
  Handlers,
  | 'getReport'
  | 'writeReport'
  | 'editReport'
  | 'addReportWork'
  | 'leaveOutOfReport'
  | 'restoreReport'
  | 'copyText'
> {
  return {
    getReport: ({ day, language }) => reports.read(day, language),
    writeReport: (ref) => reportWriter.write(ref),
    editReport: (text) => {
      reports.edit(text);
      return null;
    },
    addReportWork: (work) => {
      reports.addWork(work);
      return null;
    },
    leaveOutOfReport: (line) => {
      reports.leaveOut(line);
      return null;
    },
    restoreReport: ({ day }) => {
      reports.restore(day);
      return null;
    },
    copyText: async ({ text }) => {
      await copyText(text);
      return null;
    },
  };
}

function createRulesHandlers({
  projects,
  rules,
  spending,
}: Dependencies): Pick<Handlers, 'getRules' | 'setRules'> {
  return {
    getRules: ({ projectId }) => ({
      rules: rules.read(projectId),
      spentTodayUsd: spending.read(projectId),
    }),
    setRules: ({ projectId, ...input }) => {
      rules.set(projects.get(projectId).id, input.rules);
      return null;
    },
  };
}

type PlanningHandlers = Pick<Handlers, 'getUsage'> &
  ReturnType<typeof createRulesHandlers> &
  ReturnType<typeof createReportHandlers> &
  ReturnType<typeof createScheduleHandlers>;

/** Rules, schedules and reports. */
export function createPlanningHandlers(dependencies: Dependencies): PlanningHandlers {
  return {
    ...createRulesHandlers(dependencies),
    getUsage: ({ period }) => dependencies.usage.read(period),
    ...createReportHandlers(dependencies),
    ...createScheduleHandlers(dependencies),
  };
}
