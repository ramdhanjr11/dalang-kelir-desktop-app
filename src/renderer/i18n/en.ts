import type { Priority, TaskStatus } from '../../shared/board';

const statuses: Record<TaskStatus, string> = {
  issue: 'Issues',
  todo: 'Todo',
  running: 'In progress',
  needs_you: 'Needs you',
  done: 'Done',
};

const priorities: Record<Priority, string> = {
  low: 'Low priority',
  medium: 'Medium priority',
  high: 'High priority',
};

export const en = {
  language: 'Language',
  sampleData: 'Sample data',
  close: 'Close',
  tryAgain: 'Try again',
  board: {
    statuses,
    priorities,
    summary: (count: { done: number; left: number; waiting: number }) =>
      `${String(count.done)} done, ${String(count.left)} to go, ${
        count.waiting ? String(count.waiting) : 'nothing'
      } waiting for you`,
    needsDecision: 'Needs your decision',
    askForChanges: 'Ask for changes',
    approved: (title: string) => `${title} approved and done.`,
    reworking: (agent: string, title: string) => `${agent} is reworking ${title}.`,
    doneBy: (title: string, agent: string) => `${title}, done by ${agent}.`,
    runningCount: (count: number, limit: number) => `${String(count)} of ${String(limit)}`,
    steps: (done: number, total: number) => `${String(done)} of ${String(total)} steps`,
    waitingFor: (title: string) => `Waiting for ${title}`,
    source: 'Source',
    allSources: 'All',
    local: 'Local',
    foundBy: (name: string) => `Local, found by ${name}`,
    inRepository: (tag: string, repository: string) => `${tag} in ${repository}`,
    priority: 'Priority',
    assignedTo: 'Assigned to',
    noAgent: 'No one yet',
    noIssues: 'No issues yet. Problems that you, Dalang or an agent find appear here.',
    noIssuesFromSource: 'No issues from this source. Choose All to see the others.',
    noTodos: 'Nothing to do yet. An issue moves here once you approve it.',
    noRunning: 'No agents are running. They start with the tasks in Todo.',
    loading: 'Loading the Board…',
    failed: 'The Board could not be loaded',
    failedHelp: 'Your tasks are not changed. Try again, or restart the app if it keeps happening.',
  },
};

/** Every language has exactly the keys of the English text. */
export type Texts = typeof en;
