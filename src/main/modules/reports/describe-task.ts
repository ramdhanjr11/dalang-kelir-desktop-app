import type { AgentFailure } from '../../../shared/agent';
import type { TaskSource, TaskStatus } from '../../../shared/board';
import { REPORT_LINE, type Explanation, type ReportLine } from '../../../shared/report';
import { shorten } from './shorten';

/** Leaves room for the word the app puts in front of a step. */
const STEP_LINE = REPORT_LINE - 10;

/** What one event said about a task. */
export interface Change {
  day: string;
  status?: TaskStatus;
  steps?: { done: number; total: number };
  plan?: string[];
  /** What was done and what the result is. */
  result?: [did: string, result: string];
  /** The last words of the agent, or why it asks for something. */
  words?: string;
  failure?: AgentFailure | undefined;
  isRemoved?: boolean;
  /** For writing about the task. */
  note?: string;
}

export interface TrackedTask {
  id: string;
  title: string;
  description: string;
  source: TaskSource;
  changes: Change[];
}

const explain = (text = ''): Explanation | undefined =>
  text.trim() ? { kind: 'text', lines: [shorten(text)] } : undefined;

function explainProgress(plan: string[], done: number): Explanation | undefined {
  if (plan.length === 0) return undefined;
  const finished = shorten(plan.slice(0, done).join(', '), STEP_LINE);
  const current = plan[done];
  return {
    kind: 'progress',
    ...(finished && { finished }),
    ...(current && { current: shorten(current, STEP_LINE) }),
  };
}

function explainWaiting(past: Change[]): Explanation | undefined {
  const reason = past.findLast((change) => change.words !== undefined);
  if (reason?.failure) return { kind: 'failure', failure: reason.failure };
  return explain(reason?.words);
}

const wasWorkedOn = (past: Change[], day: string): boolean =>
  past.some((change) => change.day === day && (change.status === 'running' || change.steps));

/** The line of a task as it was at the end of a day, if it belongs in the report of that day. */
export function describeTask(task: TrackedTask, day: string): ReportLine | undefined {
  const past = task.changes.filter((change) => change.day <= day);
  const last = <Name extends keyof Change>(name: Name): Change[Name] | undefined =>
    past.findLast((change) => change[name] !== undefined)?.[name];

  if (last('isRemoved')) return undefined;

  const steps = last('steps');
  const create = (
    status: ReportLine['status'],
    explanation: Explanation | undefined,
  ): ReportLine => ({
    id: task.id,
    text: task.title,
    status,
    ...(steps && status !== 'done' && { steps }),
    ...(explanation && { explanation }),
  });
  const describeProgress = () =>
    create(
      'running',
      explainProgress(last('plan') ?? [], steps?.done ?? 0) ?? explain(task.description),
    );

  switch (last('status')) {
    case 'done': {
      // Only on the day it was finished.
      if (past.findLast((change) => change.status)?.day !== day) return undefined;
      const result = last('result');
      return create('done', result ? { kind: 'text', lines: result } : explain(last('words')));
    }
    case 'running':
      return describeProgress();
    case 'needs_you':
      return create('needs_you', explainWaiting(past));
    case 'todo':
      return wasWorkedOn(past, day)
        ? describeProgress()
        : create('todo', explain(task.description));
    default:
      // An issue is not planned work yet.
      return undefined;
  }
}
