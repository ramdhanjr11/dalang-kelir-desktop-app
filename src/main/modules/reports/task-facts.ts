import type { ReportLine } from '../../../shared/report';
import type { TrackedTask } from './describe-task';
import { shorten } from './shorten';

const LONG = 1_000;
const MOST_NOTES = 12;

const states: Record<ReportLine['status'], string> = {
  done: 'done on this day',
  running: 'in progress',
  needs_you: 'waits for a decision of the user',
  todo: 'planned, not started',
};

/** Everything that was saved about a task until the end of a day, for writing about it. */
export function collectFacts(task: TrackedTask, line: ReportLine, day: string) {
  const past = task.changes.filter((change) => change.day <= day);
  const plan = past.findLast((change) => change.plan)?.plan ?? [];
  const done = line.steps?.done ?? 0;
  const { source } = task;
  const notes = past.flatMap(({ note }) => note ?? []).slice(-MOST_NOTES);
  return {
    title: task.title,
    state: states[line.status],
    ...(source.kind !== 'local' && { issue: `#${String(source.number)} in ${source.repository}` }),
    ...(task.description && { description: shorten(task.description, LONG) }),
    ...(line.status !== 'done' &&
      plan.length > 0 && { finishedSteps: plan.slice(0, done), missingSteps: plan.slice(done) }),
    ...(notes.length > 0 && { log: notes.map((note) => shorten(note, LONG)) }),
  };
}
export type TaskFacts = ReturnType<typeof collectFacts>;
