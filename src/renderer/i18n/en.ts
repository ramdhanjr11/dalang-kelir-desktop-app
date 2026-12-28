import type { AgentFailure, AgentStop } from '../../shared/agent';
import type { RefusalReason } from '../../shared/api';
import type { Priority, TaskStatus } from '../../shared/board';
import { backup } from './en-backup';
import { report } from './en-report';
import { rules } from './en-rules';
import { schedule } from './en-schedule';
import { work } from './en-work';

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
  limit_reached: 'All places for agents are taken. Pause one or wait until it is done.',
  daily_limit: 'The daily limit of this project is reached. Raise it in Rules, or go on tomorrow.',
  no_repository:
    'Agents need a Git repository with at least one commit in the project folder. Create one, then try again.',
  wrong_password: 'The password is wrong, or the file is damaged.',
  not_a_backup: 'This file is not a backup that this version can read.',
  failed: 'That did not work and nothing was changed. Try again.',
};

const failures: Record<AgentFailure, string> = {
  signed_out: 'Claude is signed out. Sign in with the official Claude Code, then try again.',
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
    all: (count: number) => `All ${String(count)}`,
    list: 'Projects',
    search: 'Search projects',
    noMatch: 'No project has this in its name.',
    groups: { needsYou: 'Needs you', working: 'Working now', quiet: 'Quiet' },
    waiting: (count: number) => `${String(count)} waiting for you`,
    running: (count: number) => `${String(count)} ${count === 1 ? 'agent' : 'agents'} running`,
    left: (count: number) => `${String(count)} to go`,
    nothing: 'Nothing to do',
    pin: (name: string) => `Keep ${name} as a tab`,
    unpin: (name: string) => `Remove ${name} from the tabs`,
  },
  chat: {
    name: 'Chat',
    view: 'View',
    empty:
      'Tell Dalang what you want to get done. It turns your message into cards and puts agents to work.',
    you: 'You',
    dalang: 'Dalang',
    thinking: 'Dalang is thinking…',
    message: 'Message to Dalang',
    placeholder: 'For example: checkout error on mobile, add a price filter',
    keys: 'Enter sends. Shift+Enter starts a new line.',
    missing: 'Write a message first.',
    send: 'Send',
  },
  work,
  report,
  rules,
  schedule,
  backup,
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
    questions: {
      push: (agent: string) => `Let ${agent} push its work?`,
      command: (agent: string) => `Let ${agent} run this command?`,
      delete: (agent: string) => `Let ${agent} delete this file?`,
    },
    approvals: { push: 'Approve push', command: 'Approve command', delete: 'Approve delete' },
    effects: {
      push: (target: string) => `Sends the work out of this computer, to ${target}.`,
      command: (target: string) =>
        `Runs once in ${target}. A command can reach everything you can, also outside this folder.`,
      delete: () => 'Removes the file from the copy of this task. Your own folder does not change.',
    },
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
    stoppedAll: 'All agents are paused. Their progress is kept.',
    started: (title: string) => `${title} started.`,
    paused: (title: string) => `${title} paused.`,
    answer: 'Your answer',
    answerMissing: 'Write an answer first.',
    sendAnswer: 'Send answer',
  },
};

/** Every language has exactly the keys of the English text. */
export type Texts = typeof en;
