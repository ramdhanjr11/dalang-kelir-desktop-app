import type { Task } from './board';
import type { AppEvent } from './events';

export const loggedEvents = [
  'agent.assigned',
  'agent.told',
  'agent.said',
  'agent.used_tool',
  'agent.stopped',
  'agent.handed_over',
  'action.requested',
  'action.decided',
  'action.finished',
] as const;
export type LogEntry = Extract<AppEvent, { type: (typeof loggedEvents)[number] }>;

/** What the agent of one task has done so far. */
export interface WorkRecord {
  /** The names of the steps, once the agent has planned them. */
  plan: string[];
  model?: string;
  /** All sessions together, in dollars. Missing until a first turn has ended. */
  costUsd?: number;
  startedAt?: string;
  /** The newest part of the log, oldest first. */
  log: LogEntry[];
  isLogCut: boolean;
}

export interface Work extends WorkRecord {
  task: Task;
  projectName: string;
  branch: string;
}

export interface ChangedFile {
  path: string;
  added: number;
  removed: number;
}

/** A gap stands for unchanged lines that are left out. */
export interface ChangedLine {
  kind: 'added' | 'removed' | 'same' | 'gap';
  /** The line number in the new file, or in the old one for a removed line. */
  number?: number;
  text: string;
}

export interface FileChange {
  /** Empty when the file cannot be shown as text. */
  lines: ChangedLine[];
  isCut: boolean;
}
