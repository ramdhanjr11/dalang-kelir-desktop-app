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
  openTerminal: 'Open in terminal',
  terminalOpened: (title: string) => `A terminal opened in the folder of ${title}.`,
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
  told: 'Message to the agent',
  handedOver: (model: string) => `Handed over to a new session with ${model}`,
  handOver: {
    open: 'Change model or account',
    help: 'The agent stops, and a new session goes on with a summary of the goal, your decisions, the changed files and what is left. The files and the log stay.',
    account:
      'To use another Claude account, first sign in to it with the official Claude Code. Dalang Kelir never changes the account by itself.',
    model: 'Go on with',
    start: 'Hand over',
  },
  asked: 'Asked for permission',
  decisions,
  resultOk: 'Result',
  resultFailed: 'This did not work',
  changeDirection: 'Want to change the direction of this work?',
  talkToDalang: 'Talk to Dalang',
};
