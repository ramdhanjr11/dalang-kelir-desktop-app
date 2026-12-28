import type { TaskStatus } from '../../../shared/board';
import { dayOf } from '../../../shared/day';
import type { AppEvent } from '../../../shared/events';
import type { ReportLine } from '../../../shared/report';

interface Change {
  day: string;
  status?: TaskStatus;
  steps?: { done: number; total: number };
}

interface TrackedTask {
  id: string;
  title: string;
  changes: Change[];
}

/** The line of a task as it was at the end of a day, if it belongs in the report of that day. */
function describe({ id, title, changes }: TrackedTask, day: string): ReportLine | undefined {
  const past = changes.filter((change) => change.day <= day);
  const status = past.findLast((change) => change.status)?.status;
  const steps = past.findLast((change) => change.steps)?.steps;
  const line = { id, text: title, ...(steps && { steps }) };
  switch (status) {
    case 'done':
      // Only on the day it was finished.
      return past.at(-1)?.day === day ? { id, text: title, status } : undefined;
    case 'todo': {
      const wasWorkedOn = past.some(
        (change) => change.day === day && (change.status === 'running' || change.steps),
      );
      return { ...line, status: wasWorkedOn ? 'running' : 'todo' };
    }
    case 'running':
    case 'needs_you':
      return { ...line, status };
    default:
      // An issue is not planned work yet.
      return undefined;
  }
}

/** Remembers on which day every task changed, so any earlier day can be shown again. */
export class TaskDays {
  readonly #projects = new Map<string, Map<string, TrackedTask>>();

  list(projectId: string, day: string): ReportLine[] {
    const tasks = this.#projects.get(projectId)?.values() ?? [];
    return [...tasks].flatMap((task) => describe(task, day) ?? []);
  }

  readonly apply = ({ type, projectId, createdAt, payload }: AppEvent): void => {
    const day = dayOf(createdAt);
    switch (type) {
      case 'task.added': {
        const tasks = this.#projects.get(projectId) ?? new Map<string, TrackedTask>();
        const { taskId: id, title, status } = payload;
        this.#projects.set(projectId, tasks.set(id, { id, title, changes: [{ day, status }] }));
        break;
      }
      case 'task.moved':
        this.#add(projectId, payload.taskId, { day, status: payload.to });
        break;
      case 'agent.progressed': {
        const { done, total } = payload;
        this.#add(projectId, payload.taskId, { day, steps: { done, total } });
        break;
      }
      default:
        break;
    }
  };

  #add(projectId: string, taskId: string, change: Change): void {
    this.#projects.get(projectId)?.get(taskId)?.changes.push(change);
  }
}
