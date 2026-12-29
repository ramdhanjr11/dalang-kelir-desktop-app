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
  usage,
  copyText,
}: Dependencies): Pick<
  Handlers,
  'getUsage' | 'getReport' | 'addReportWork' | 'leaveOutOfReport' | 'restoreReport' | 'copyText'
> {
  return {
    getUsage: ({ period }) => usage.read(period),
    getReport: ({ day }) => reports.read(day),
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

type PlanningHandlers = ReturnType<typeof createRulesHandlers> &
  ReturnType<typeof createReportHandlers> &
  ReturnType<typeof createScheduleHandlers>;

/** Rules, schedules and reports. */
export function createPlanningHandlers(dependencies: Dependencies): PlanningHandlers {
  return {
    ...createRulesHandlers(dependencies),
    ...createReportHandlers(dependencies),
    ...createScheduleHandlers(dependencies),
  };
}
