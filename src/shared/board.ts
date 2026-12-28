import { z } from 'zod';
import type { AgentStop } from './agent';

export const taskStatusSchema = z.enum(['issue', 'todo', 'running', 'needs_you', 'done']);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const prioritySchema = z.enum(['low', 'medium', 'high']);
export type Priority = z.infer<typeof prioritySchema>;

export const taskSourceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('github'), number: z.int().positive(), repository: z.string() }),
  z.object({ kind: z.literal('gitlab'), number: z.int().positive(), repository: z.string() }),
  z.object({ kind: z.literal('local'), by: z.string() }),
]);
export type TaskSource = z.infer<typeof taskSourceSchema>;

/** One exact action that waits for the user. */
export interface PendingAction {
  question: string;
  approveText: string;
  effect: string;
  command: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  source: TaskSource;
  /** The id of the task that must be done first. */
  waitsFor?: string;
  agent?: string;
  steps?: { done: number; total: number };
  /** How the agent stopped, until it is started again. */
  stop?: AgentStop;
  pendingAction?: PendingAction;
}

export interface Project {
  id: string;
  name: string;
  folder: string;
}

export interface Board {
  project: Project;
  doneCount: number;
  agentLimit: number;
  /** Unfinished tasks, in the order the user gave them. */
  tasks: Task[];
}
