import type { Project, Task } from '../../../shared/board';
import { dayOf } from '../../../shared/day';
import type { Inbox, InboxItem } from '../../../shared/inbox';
import { doesPass } from '../../../shared/schedule';
import type { EventBus } from '../../platform/event-bus';
import type { BoardService } from '../board';
import type { ProjectService } from '../projects';
import type { Schedules } from '../schedules';
import { AnswerHistory } from './answer-history';

interface InboxDependencies {
  bus: EventBus;
  board: BoardService;
  projects: ProjectService;
  schedules: Schedules;
}

export interface InboxService {
  read: () => Inbox;
}

const compareItems = (one: InboxItem, two: InboxItem) =>
  Number(one.kind === 'idea') - Number(two.kind === 'idea') || one.since.localeCompare(two.since);

/** Everything in all projects that waits for the user. It changes nothing. */
export function createInboxService(dependencies: InboxDependencies): InboxService {
  const { bus, board, projects, schedules } = dependencies;
  const history = new AnswerHistory();
  bus.follow(history);

  const describeTask = ({ id, name }: Project, task: Task): InboxItem[] => {
    const since = history.findSince(task.id) ?? '';
    const shared = { project: { id, name }, since, task };
    const { status, pendingAction } = task;
    if (pendingAction) return [{ ...shared, id: pendingAction.id, kind: 'permission' }];
    if (status === 'needs_you') return [{ ...shared, id: `${task.id} ${since}`, kind: 'question' }];
    return status === 'issue' ? [{ ...shared, id: task.id, kind: 'idea' }] : [];
  };
  const listSchedules = ({ id, name }: Project): InboxItem[] =>
    schedules.read(id).flatMap((schedule): InboxItem[] => {
      const { waiting } = schedule;
      if (!waiting || doesPass(waiting.reason)) return [];
      const since = waiting.dueAt;
      const itemId = `${schedule.id} ${since}`;
      return [{ id: itemId, kind: 'schedule', project: { id, name }, since, schedule }];
    });
  const listAnswered = () =>
    history.list(dayOf(new Date())).flatMap(({ projectId, ...answer }) => {
      const title =
        'title' in answer ? answer.title : board.findTitle({ projectId, taskId: answer.taskId });
      const projectName = projects.listAll().find(({ id }) => id === projectId)?.name;
      // What it was about may be unreadable.
      return title && projectName ? [{ ...answer, title, projectName }] : [];
    });

  return {
    read: () => ({
      waiting: projects
        .list()
        .flatMap((project) => [
          ...board.read(project.id).tasks.flatMap((task) => describeTask(project, task)),
          ...listSchedules(project),
        ])
        .sort(compareItems),
      answered: listAnswered(),
    }),
  };
}
