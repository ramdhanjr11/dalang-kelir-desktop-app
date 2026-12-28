import type { Project } from './board';

export const PINNED_LIMIT = 3;

/** A project as the switcher shows it. */
export interface ProjectSummary extends Project {
  isPinned: boolean;
  /** Tasks and schedules that wait for an answer or a decision. */
  needsYou: number;
  running: number;
  /** Tasks that nobody has started. */
  left: number;
  isDalangThinking: boolean;
}
