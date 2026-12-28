import type { RefusalReason } from '../../shared/api';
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

const refusals: Record<RefusalReason, string> = {
  not_allowed: 'This task cannot move there now. Its status may have just changed.',
  waits_for_other: 'This task waits for another one. Finish that one first.',
  not_found: 'This no longer exists. It may have just changed.',
  name_taken: 'Another project already has that name. Choose a different one.',
  folder_missing: 'That folder does not exist. Choose another one.',
  failed: 'That did not work and nothing was changed. Try again.',
};

export const en = {
  language: 'Language',
  close: 'Close',
  cancel: 'Cancel',
  refusals,
  tryAgain: 'Try again',
  loading: 'Loading…',
  loadFailed: 'Your data could not be loaded',
  loadFailedHelp: 'Nothing was changed. Try again, or restart the app if it keeps happening.',
  project: {
    add: 'Add a Dalang',
    help: 'Each Dalang runs one project, with its own chat, board and permissions.',
    name: 'Project name',
    nameMissing: 'Give the project a name first.',
    folder: 'Working folder',
    noFolder: 'No folder chosen yet',
    chooseFolder: 'Choose folder',
    folderMissing: 'Choose the folder Dalang should work in.',
    create: 'Create Dalang',
  },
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
    addedByYou: 'Local, added by you',
    foundBy: (name: string) => `Local, found by ${name}`,
    inRepository: (tag: string, repository: string) => `${tag} in ${repository}`,
    priority: 'Priority',
    assignedTo: 'Assigned to',
    noAgent: 'No one yet',
    noIssues: 'No issues yet. Problems that you, Dalang or an agent find appear here.',
    noIssuesFromSource: 'No issues from this source. Choose All to see the others.',
    noTodos: 'Nothing to do yet. An issue moves here once you approve it.',
    noRunning: 'No agents are running. They start with the tasks in Todo.',
    addTask: 'Add a task',
    taskTitle: 'Title',
    taskTitleMissing: 'Give the task a title first.',
    description: 'Description (optional)',
    kind: 'Column',
    moveToTodo: 'Move to Todo',
    movedToTodo: (title: string) => `${title} moved to Todo.`,
    added: (title: string) => `${title} added to the Board.`,
    moveUp: 'Move up',
    moveDown: 'Move down',
  },
};

/** Every language has exactly the keys of the English text. */
export type Texts = typeof en;
