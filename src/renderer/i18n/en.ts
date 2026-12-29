import type { AgentFailure, AgentStop } from '../../shared/agent';
import type { Priority, TaskStatus } from '../../shared/board';
import { awake } from './en-awake';
import { backup } from './en-backup';
import { broken } from './en-broken';
import { chat } from './en-chat';
import { claude } from './en-claude';
import { computers } from './en-computers';
import { move } from './en-move';
import { decision } from './en-decision';
import { inbox } from './en-inbox';
import { password } from './en-password';
import { project } from './en-project';
import { refusals } from './en-refusals';
import { report } from './en-report';
import { rules } from './en-rules';
import { schedule } from './en-schedule';
import { search } from './en-search';
import { usage } from './en-usage';
import { vault } from './en-vault';
import { addition } from './en-addition';
import { work } from './en-work';
import { workspace } from './en-workspace';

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

const failures: Record<AgentFailure, string> = {
  signed_out: 'Claude is not signed in on this computer. Sign in here, then try again.',
  usage_limit: 'The usage limit of this Claude account is reached. Try again when it resets.',
  over_budget:
    'The agent reached its spending limit. If you let it go on, it may spend that much again.',
  overloaded: 'Claude is too busy right now. Try again in a few minutes.',
  model_missing: 'This account cannot use the chosen model.',
  history_missing: 'The earlier conversation is gone. A new one starts with the saved files.',
  stopped_unexpectedly: 'The agent stopped unexpectedly. Its files are kept.',
};

const stops: Record<AgentStop['reason'], string> = {
  finished: 'Finished',
  paused: 'Paused. The progress is kept.',
  interrupted: 'The app closed while this was running. The progress is kept.',
  asked: 'Waiting for your answer',
  failed: 'Stopped by a problem',
};

export const en = {
  language: 'Language',
  close: 'Close',
  cancel: 'Cancel',
  save: 'Save',
  refusals,
  tryAgain: 'Try again',
  loading: 'Loading…',
  loadFailed: 'Your data could not be loaded',
  loadFailedHelp: 'Nothing was changed. Try again, or restart the app if it keeps happening.',
  broken,
  note: {
    open: 'Open task',
    close: 'Close this note',
    undo: 'Undo',
    needsYou: (agent: string, title: string) => `${agent} needs you: ${title}`,
  },
  dialog: {
    lose: 'Discard what you typed?',
    keep: 'Keep writing',
    discard: 'Discard',
  },
  closing: {
    title: 'Agents are still working',
    help: 'They can go on in the background. The app is then in the system tray, next to the clock. If you stop them, their tasks go back to Todo and their files stay.',
    keep: 'Keep working',
    stop: 'Stop and close',
  },
  project,
  chat,
  work,
  addition,
  workspace,
  inbox,
  usage,
  password,
  vault,
  computers,
  move,
  search,
  report,
  rules,
  schedule,
  awake,
  backup,
  claude,
  permissions: {
    title: 'Permissions',
    help: 'What agents may do in this project. Every request is logged.',
    kinds: { push: 'Push work', command: 'Run commands', delete: 'Delete files' },
    levels: { deny: 'Never', ask: 'Ask me every time', auto: 'Always, without asking' },
    neverAutomatic: 'Commands and deleting always need your answer.',
  },
  board: {
    name: 'Board',
    statuses,
    priorities,
    summary: (count: { done: number; left: number; waiting: number }) =>
      `${String(count.done)} done, ${String(count.left)} to go, ${
        count.waiting ? String(count.waiting) : 'nothing'
      } waiting for you`,
    needsDecision: 'Needs your decision',
    waitingForDecision: 'Waiting for your decision',
    ...decision,
    requestOf: (title: string, reason: string) => `For ${title}: ${reason}`,
    deny: 'Deny',
    denyTitle: 'Deny this request?',
    denyHelp: 'The agent goes on without it. You can tell it what to do instead.',
    denyMessage: 'What should it do instead? (optional)',
    allowed: (agent: string) => `Approved. ${agent} goes on.`,
    denied: (agent: string) => `Denied. ${agent} goes on without it.`,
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
    getIssues: 'Get issues',
    gettingIssues: 'Getting issues…',
    gotIssues: (count: number) => {
      if (count === 0) return 'There are no new issues.';
      return count === 1
        ? '1 new issue on the Board.'
        : `${String(count)} new issues on the Board.`;
    },
    openIssue: (host: string) => `Open on ${host}`,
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
    failures,
    stops,
    start: 'Start',
    goOn: 'Go on',
    tryAgain: 'Try again',
    pause: 'Pause',
    stopAll: 'Stop all agents',
    editTask: 'Edit task',
    edit: 'Edit',
    edited: (title: string) => `${title} saved.`,
    remove: 'Remove',
    removed: (title: string) => `${title} removed from the Board.`,
    showFinished: (count: number) => `Show finished tasks (${String(count)})`,
    hideFinished: 'Hide finished tasks',
    stoppedAll: 'All agents are paused. Their progress is kept.',
    started: (title: string) => `${title} started.`,
    paused: (title: string) => `${title} paused.`,
    answer: 'Your answer',
    chooseAnswer: 'Choose an answer',
    ownAnswer: 'Or in your own words',
    suggested: 'Suggested',
    answerMissing: 'Write an answer first.',
    sendAnswer: 'Send answer',
  },
};

/** Every language has exactly the keys of the English text. */
export type Texts = typeof en;
