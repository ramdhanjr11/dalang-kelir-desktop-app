import type { Project, Task } from './board';

export const PINNED_LIMIT = 3;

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
  /** The other computer where its agents run, if it is not this one. */
  runsOn?: string | undefined;
  activeTasks: ActiveTask[];
}
