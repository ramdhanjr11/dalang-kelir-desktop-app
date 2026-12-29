import type { AppEvent } from '../../../shared/events';
import type { InboxItem } from '../../../shared/inbox';
import type { NoticeSettings } from '../../../shared/notice';
import type { EventBus } from '../../platform/event-bus';
import type { BoardService } from '../board';
import type { InboxService } from '../inbox';
import type { ProjectService } from '../projects';
import { describeCount, writeNotice, type News, type Notice } from './write-notice';

/** Long enough to turn several things at once into one notice. */
const COLLECT_FOR = 1_000;

interface NoticesDependencies {
  bus: EventBus;
  board: BoardService;
  projects: ProjectService;
  inbox: InboxService;
  /** While the user looks at the window, the window itself tells the news. */
  isInFront: () => boolean;
  show: (notice: Notice) => void;
  showCount: (count: number, text: string) => void;
}

function describeWaiting(item: InboxItem): News {
  const { project } = item;
  if (item.kind === 'schedule') {
    const { title } = item.schedule;
    return { kind: 'waiting', title, projectName: project.name, target: null };
  }
  const { id: taskId, title, agent, stop } = item.task;
  const kind = item.kind === 'question' && stop?.reason === 'failed' ? 'failed' : 'waiting';
  const target = { projectId: project.id, taskId };
  return { kind, title, agent, projectName: project.name, target };
}

/** Tells the user what happened while the window was not in front. */
export class Notices {
  readonly #outside: NoticesDependencies;
  #settings: NoticeSettings | undefined;
  #known: Set<string>;
  #done: News[] = [];
  #timer: NodeJS.Timeout | undefined;

  constructor(outside: NoticesDependencies) {
    this.#outside = outside;
    // What already waited when the app opened is in the Inbox. It is not news.
    this.#known = new Set(this.#readWaiting().map(({ id }) => id));
    outside.bus.onRecorded((events) => {
      events.forEach(this.#collect);
      this.#timer ??= setTimeout(this.#tell, COLLECT_FOR);
    });
    outside.bus.onMerged(() => {
      this.#findNew();
    });
  }

  /** The page decides, because it knows the language and what the user wants to hear. */
  set(settings: NoticeSettings): void {
    this.#settings = settings;
    this.#showCount(this.#readWaiting().length);
  }

  close(): void {
    clearTimeout(this.#timer);
  }

  readonly #collect = ({ type, projectId, payload }: AppEvent): void => {
    if (type !== 'task.moved' || payload.to !== 'done') return;
    const { taskId } = payload;
    const { title, agent } = this.#outside.board.get({ projectId, taskId });
    const projectName = this.#outside.projects.get(projectId).name;
    this.#done.push({
      kind: 'done',
      title,
      agent,
      projectName,
      target: { projectId, taskId },
    });
  };

  readonly #tell = (): void => {
    this.#timer = undefined;
    const news = [...this.#findNew().map(describeWaiting), ...this.#done];
    this.#done = [];
    const { isInFront, show } = this.#outside;
    const settings = this.#settings;
    if (!settings || isInFront()) return;
    const wanted = news.filter(({ kind }) => settings.kinds[kind]);
    if (wanted.length > 0) show(writeNotice(wanted, settings.language));
  };

  /** An idea can wait for days, so it is not worth a notice. */
  #readWaiting(): InboxItem[] {
    return this.#outside.inbox.read().waiting.filter(({ kind }) => kind !== 'idea');
  }

  #findNew(): InboxItem[] {
    const waiting = this.#readWaiting();
    const before = this.#known;
    this.#known = new Set(waiting.map(({ id }) => id));
    this.#showCount(waiting.length);
    return waiting.filter(({ id }) => !before.has(id));
  }

  #showCount(count: number): void {
    if (!this.#settings) return;
    this.#outside.showCount(count, describeCount(count, this.#settings.language));
  }
}
