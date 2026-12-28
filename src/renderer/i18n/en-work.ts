import type { Decision } from '../../shared/permission';

const decisions: Record<Decision, string> = {
  approved: 'You approved it',
  denied: 'You denied it',
  automatic: 'Allowed by the permissions',
  blocked: 'Refused by the permissions',
  cancelled: 'Withdrawn, because the agent stopped',
};

/** Texts of the screen of one agent. */
export const work = {
  open: 'See the work',
  back: (project: string) => `Back to ${project}`,
  statuses: {
    running: (agent: string, time: string) => `${agent} has been on this since ${time}`,
    idle: (agent: string) => `${agent} is not working on this now`,
  },
  steps: 'Steps',
  noSteps: 'The agent has not planned its steps yet.',
  step: { done: 'Done', current: 'In progress', next: 'Up next' },
  details: 'Details',
  branch: 'Branch',
  model: 'Model',
  cost: 'Estimated cost',
  unknown: 'Not known yet',
  changes: 'Changes',
  log: 'Log',
  noChanges: 'No files are changed yet.',
  notText: 'There is no text to show for this file.',
  files: 'Changed files',
  changesIn: (path: string) => `Changes in ${path}`,
  lineCount: (added: number, removed: number) =>
    `${String(added)} lines added, ${String(removed)} removed`,
  cutChange: 'Only the first part is shown, because this change is very large.',
  cutLog: 'Only the newest part of the log is shown.',
  noLog: 'Nothing has happened yet.',
  startedWork: (agent: string) => `${agent} started`,
  asked: 'Asked for permission',
  decisions,
  resultOk: 'Result',
  resultFailed: 'This did not work',
  changeDirection: 'Want to change the direction of this work?',
  talkToDalang: 'Talk to Dalang',
};
