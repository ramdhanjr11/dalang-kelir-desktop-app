export type TaskStatus = 'issue' | 'todo' | 'running' | 'needs_you' | 'done';
export type Priority = 'low' | 'medium' | 'high';

export type TaskSource =
  { kind: 'github' | 'gitlab'; number: number; repository: string } | { kind: 'local'; by: string };

/** One exact action that waits for the user. */
export interface PendingAction {
  question: string;
  approveText: string;
  effect: string;
  command: string;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  source: TaskSource;
  /** The id of the task that must be done first. */
  waitsFor?: number;
  agent?: string;
  steps?: { done: number; total: number };
  pendingAction?: PendingAction;
}

export interface Board {
  projectName: string;
  /** Finished tasks that are no longer on the Board. */
  archivedCount: number;
  agentLimit: number;
  tasks: Task[];
}
