import { z } from 'zod';
import type { AgentStop, AnswerOption } from './agent';
import type { Action, Permissions } from './permission';

export const taskStatusSchema = z.enum(['issue', 'todo', 'running', 'needs_you', 'done']);
export type TaskStatus = z.infer<typeof taskStatusSchema>;

export const prioritySchema = z.enum(['low', 'medium', 'high']);
export type Priority = z.infer<typeof prioritySchema>;

export const taskSourceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('github'), number: z.int().positive(), repository: z.string() }),
  z.object({
    kind: z.literal('gitlab'),
    number: z.int().positive(),
    repository: z.string(),
    /** Missing for gitlab.com. */
    address: z.string().optional(),
  }),
  z.object({ kind: z.literal('local'), by: z.string() }),
]);
export type TaskSource = z.infer<typeof taskSourceSchema>;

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
  /** The user changed its words after an agent had read them. */
  isEdited?: boolean;
  /** How the agent stopped, until it is started again. */
  stop?: AgentStop;
  /** Answers to choose from, when the agent asked something. */
  options?: AnswerOption[];
  /** The action that waits for the user. */
  pendingAction?: Action;
}

export interface FinishedTask {
  id: string;
  title: string;
  agent?: string | undefined;
  finishedAt: string;
  /** The user added its work to the project. */
  isAdded?: boolean | undefined;
}

export interface Project {
  id: string;
  name: string;
  folder: string;
}

/** Where a project is that does not run here. */
export interface Elsewhere {
  /** The computer that has it, or had it last. */
  computer: string;
  /** It is ready for any computer to go on with. */
  isReleased: boolean;
}

export interface Board {
  project: Project;
  /** Missing if its agents run on this computer. */
  elsewhere?: Elsewhere | undefined;
  doneCount: number;
  agentLimit: number;
  permissions: Permissions;
  isDalangThinking: boolean;
  /** Schedules that wait for the user. */
  waitingSchedules: number;
  /** Unfinished tasks, in the order the user gave them. */
  tasks: Task[];
}
