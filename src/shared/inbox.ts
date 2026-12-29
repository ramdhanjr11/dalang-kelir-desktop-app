import type { Project, Task } from './board';
import type { Schedule } from './schedule';

interface Waiting {
  /** Changes when the same task waits for something else. */
  id: string;
  project: Pick<Project, 'id' | 'name'>;
  since: string;
}

export type TaskItem = Waiting & { kind: 'permission' | 'question' | 'idea'; task: Task };
export type ScheduleItem = Waiting & { kind: 'schedule'; schedule: Schedule };
/** One thing in any project that the user can decide or answer. */
export type InboxItem = TaskItem | ScheduleItem;
export type InboxKind = InboxItem['kind'];

export interface Answered {
  id: string;
  projectName: string;
  title: string;
  answer: 'approved' | 'denied' | 'told' | 'moved' | 'started' | 'skipped';
  /** The user's own words, if there were any. */
  text?: string;
  at: string;
}

export interface Inbox {
  /** Ideas come last, and what waits longest comes first. */
  waiting: InboxItem[];
  /** Today's answers, newest first. */
  answered: Answered[];
}
