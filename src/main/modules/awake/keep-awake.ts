import type { AwakeSettings } from '../../../shared/awake';
import type { EventBus } from '../../platform/event-bus';
import type { Dalang, Supervisor } from '../agents';
import type { ProjectService } from '../projects';

/** Long enough for Dalang to start the next task, so the screen does not go off in between. */
const SETTLE_FOR = 1_000;

interface KeepAwakeDependencies {
  bus: EventBus;
  projects: ProjectService;
  supervisor: Supervisor;
  dalang: Dalang;
  /** Asks Windows to stay awake, or takes that back. */
  stayAwake: (isNeeded: boolean) => void;
}

/** Keeps the computer awake while there is work that would stop if it went to sleep. */
export class KeepAwake {
  readonly #outside: KeepAwakeDependencies;
  #settings: AwakeSettings | undefined;
  #working: readonly string[] = [];
  #timer: NodeJS.Timeout | undefined;
  #tellChange: () => void = () => undefined;

  constructor(outside: KeepAwakeDependencies) {
    this.#outside = outside;
    const checkSoon = () => {
      this.#timer ??= setTimeout(this.#check, SETTLE_FOR);
    };
    outside.bus.onRecorded(checkSoon);
    outside.bus.onMerged(checkSoon);
  }

  /** The page decides, because each computer has its own choice. */
  set(settings: AwakeSettings): void {
    this.#settings = settings;
    this.#check();
  }

  /** Whether the computer stays awake because of this project now. */
  isFor(projectId: string): boolean {
    return this.#working.includes(projectId);
  }

  onChange(listener: () => void): void {
    this.#tellChange = listener;
  }

  close(): void {
    clearTimeout(this.#timer);
    this.#outside.stayAwake(false);
  }

  readonly #check = (): void => {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    const before = this.#working;
    this.#working = this.#findWorking();
    if (before.join() === this.#working.join()) return;
    this.#outside.stayAwake(this.#working.length > 0);
    this.#tellChange();
  };

  #findWorking(): string[] {
    if (!this.#settings) return [];
    const { projectsOff } = this.#settings;
    const { projects, supervisor, dalang } = this.#outside;
    return projects
      .list()
      .map(({ id }) => id)
      .filter((id) => !projectsOff.includes(id))
      .filter((id) => supervisor.isWorkingOn(id) || dalang.isThinking(id));
  }
}
