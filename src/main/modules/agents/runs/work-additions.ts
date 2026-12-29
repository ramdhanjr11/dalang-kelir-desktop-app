import type { Addition, AdditionResponses } from '../../../../shared/addition';
import type { EventBus } from '../../../platform/event-bus';
import { Refusal } from '../../../refusal';
import type { BoardService, TaskRef } from '../../board';
import type { ProjectService } from '../../projects';
import type { Additions } from '../git/additions.adapter';

interface AdditionDependencies {
  bus: EventBus;
  board: BoardService;
  projects: ProjectService;
  additions: Additions;
}

/** Brings finished work into the project. Only the user can ask for it, never an AI. */
export class WorkAdditions {
  readonly #dependencies: AdditionDependencies;
  /** One at a time, because they all change the same folder. */
  #last: Promise<unknown> = Promise.resolve();

  constructor(dependencies: AdditionDependencies) {
    this.#dependencies = dependencies;
  }

  async check(ref: TaskRef): Promise<Addition> {
    const { board, additions } = this.#dependencies;
    if (board.get(ref).status !== 'done') return { status: 'none' };
    return additions.check(this.#folderOf(ref), ref.taskId);
  }

  add(ref: TaskRef, commit: string): Promise<AdditionResponses['addToProject']> {
    const added = this.#last.then(() => this.#add(ref, commit));
    this.#last = added.catch(() => undefined);
    return added;
  }

  async #add(ref: TaskRef, commit: string): Promise<AdditionResponses['addToProject']> {
    const { bus, board, additions } = this.#dependencies;
    const { projectId, taskId } = ref;
    const { status, title } = board.get(ref);
    if (status !== 'done') throw new Refusal('not_allowed');
    const work = { taskId, commit, title };
    const { target, isCopyKept } = await additions.add(this.#folderOf(ref), work);
    const payload = { taskId, commit, target };
    bus.record({ type: 'work.added', version: 1, projectId, payload });
    return { isCopyKept };
  }

  /** The task must exist in this project, so an id can never point to another folder. */
  #folderOf({ projectId }: TaskRef): string {
    const { projects } = this.#dependencies;
    projects.checkHere(projectId);
    return projects.get(projectId).folder;
  }
}
