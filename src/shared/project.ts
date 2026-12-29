import { z } from 'zod';
import type { Elsewhere, Project, Task } from './board';

export const PINNED_LIMIT = 3;

export const newProjectSchema = z.object({
  name: z.string().trim().min(1).max(60),
  folder: z.string().min(1),
  /** What to do about a folder without a repository. Missing until the user has decided. */
  repository: z.enum(['create', 'none']).optional(),
});
export type NewProject = z.infer<typeof newProjectSchema>;

/** A task that an agent works on now, or that waits for the user. */
export type ActiveTask = Pick<Task, 'id' | 'title' | 'steps'> & {
  agent: string;
  needsYou: boolean;
};

/** A project as the switcher shows it. */
export interface ProjectSummary extends Project {
  isPinned: boolean;
  /** Tasks and schedules that wait for an answer or a decision. */
  needsYou: number;
  running: number;
  /** Tasks that nobody has started. */
  left: number;
  isDalangThinking: boolean;
  /** Whether this computer stays awake because of its work. */
  isKeepingAwake: boolean;
  /** Missing if its agents run on this computer. */
  elsewhere?: Elsewhere | undefined;
  activeTasks: ActiveTask[];
}
