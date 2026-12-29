import type { Project } from '../../../shared/board';
import { Refusal } from '../../refusal';
import type { Dalang, Supervisor, Workspaces } from '../agents';
import type { BoardService } from '../board';
import type { ProjectService } from '../projects';

interface ChangeDependencies {
  projects: ProjectService;
  board: BoardService;
  supervisor: Supervisor;
  dalang: Dalang;
  workspaces: Workspaces;
}

/** Renames, points to another folder or puts away a project. Its files are never touched. */
export class ProjectChanges {
  readonly #dependencies: ChangeDependencies;

  constructor(dependencies: ChangeDependencies) {
    this.#dependencies = dependencies;
  }

  /** The folder goes first, because only that can be refused after the name was checked. */
  async save({ id, name, folder }: Project): Promise<void> {
    const { projects } = this.#dependencies;
    projects.checkName(id, name);
    if (projects.get(id).folder !== folder) await this.#changeFolder(id, folder);
    projects.rename(id, name);
  }

  async archive(projectId: string): Promise<void> {
    const { projects, dalang } = this.#dependencies;
    projects.checkHere(projectId);
    this.#checkQuiet(projectId);
    projects.setArchived(projectId, true);
    await dalang.stop(projectId);
  }

  async #changeFolder(projectId: string, folder: string): Promise<void> {
    const { projects, board, dalang, workspaces } = this.#dependencies;
    projects.checkHere(projectId);
    projects.checkFolder(folder);
    this.#checkQuiet(projectId);
    projects.setMoving(projectId, true);
    try {
      const started = board.read(projectId).tasks.filter(({ agent }) => agent);
      await workspaces.follow(folder, {
        needed: started.map(({ id }) => id),
        finished: board.readFinished(projectId).map(({ id }) => id),
      });
      // Its next message opens a new session that reads the new folder.
      await dalang.stop(projectId);
      projects.changeFolder(projectId, folder);
    } finally {
      projects.setMoving(projectId, false);
    }
  }

  #checkQuiet(projectId: string): void {
    const { supervisor, dalang } = this.#dependencies;
    if (supervisor.isBusy(projectId) || dalang.isThinking(projectId)) {
      throw new Refusal('still_working');
    }
  }
}
