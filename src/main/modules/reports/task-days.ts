import { dayOf } from '../../../shared/day';
import type { AppEvent } from '../../../shared/events';
import type { ReportLine } from '../../../shared/report';
import { collectFacts, type TaskFacts } from './task-facts';
import { describeTask, type Change, type TrackedTask } from './describe-task';

/** What an event says about its task, if the report needs it. */
function readChange({ type, payload }: AppEvent): Omit<Change, 'day'> | undefined {
  switch (type) {
    case 'task.moved':
      return { status: payload.to };
    case 'agent.planned':
      return { plan: payload.steps };
    case 'agent.progressed':
      return { steps: { done: payload.done, total: payload.total } };
    case 'agent.reported':
      return {
        result: [payload.did, payload.result],
        note: `Reported: ${payload.did} ${payload.result}`,
      };
    case 'agent.stopped':
      return {
        words: payload.stop.detail,
        failure: payload.stop.failure,
        note: `Stopped (${payload.stop.failure ?? payload.stop.reason}): ${payload.stop.detail}`,
      };
    case 'action.requested':
      return {
        words: payload.action.reason,
        note: `Asked to ${payload.action.kind.replaceAll('_', ' ')}: ${payload.action.reason}`,
      };
    case 'action.decided':
      return { note: `The request was ${payload.decision}.` };
    case 'action.finished':
      return { note: `The action ${payload.isOk ? 'worked' : 'failed'}: ${payload.result}` };
    case 'task.removed':
    case 'task.restored':
      return { isRemoved: type === 'task.removed' };
    default:
      return undefined;
  }
}

/** Remembers on which day every task changed, so any earlier day can be shown again. */
export class TaskDays {
  readonly #projects = new Map<string, Map<string, TrackedTask>>();
  #firstDay: string | undefined;

  /** The day of the very first event. */
  get firstDay(): string | undefined {
    return this.#firstDay;
  }

  list(projectId: string, day: string): ReportLine[] {
    const tasks = this.#projects.get(projectId)?.values() ?? [];
    return [...tasks].flatMap((task) => describeTask(task, day) ?? []);
  }

  /** What is known about these tasks, for writing about the day. */
  listFacts(projectId: string, day: string, lines: readonly ReportLine[]): TaskFacts[] {
    const tasks = this.#projects.get(projectId);
    return lines.flatMap((line) => {
      const task = tasks?.get(line.id);
      return task ? [collectFacts(task, line, day)] : [];
    });
  }

  reset(): void {
    this.#projects.clear();
    this.#firstDay = undefined;
  }

  readonly apply = (event: AppEvent): void => {
    const { type, projectId, createdAt, payload } = event;
    const day = dayOf(createdAt);
    this.#firstDay ??= day;
    if (type === 'task.added') {
      const { taskId: id, title, description, source, status } = payload;
      const tasks = this.#projects.get(projectId) ?? new Map<string, TrackedTask>();
      this.#projects.set(
        projectId,
        tasks.set(id, { id, title, description, source, changes: [{ day, status }] }),
      );
      return;
    }
    if (type === 'task.edited') {
      const { taskId, ...words } = payload;
      const task = this.#projects.get(projectId)?.get(taskId);
      if (task) Object.assign(task, words);
      return;
    }
    const change = readChange(event);
    if (!change || !('taskId' in payload) || !payload.taskId) return;
    this.#projects
      .get(projectId)
      ?.get(payload.taskId)
      ?.changes.push({ day, ...change });
  };
}
