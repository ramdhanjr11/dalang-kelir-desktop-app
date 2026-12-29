import type { ReleaseCheck, TakeCheck } from '../../../shared/move';
import { Refusal } from '../../refusal';
import type { AgentProvider, Branches, Dalang, Supervisor } from '../agents';
import type { ProjectService } from '../projects';
import type { Sync } from '../sync';
import type { Accounts } from '../vault';

interface MoveDependencies {
  projects: ProjectService;
  supervisor: Supervisor;
  dalang: Dalang;
  branches: Branches;
  provider: AgentProvider;
  accounts: Accounts;
  sync: Pick<Sync, 'check' | 'isCurrent'>;
}

/**
 * Moves a project in two steps: its computer lets go of it, and another one takes it. If the
 * first computer is lost, the second step works alone.
 */
export class Moves {
  readonly #dependencies: MoveDependencies;

  constructor(dependencies: MoveDependencies) {
    this.#dependencies = dependencies;
  }

  async checkRelease(projectId: string): Promise<ReleaseCheck> {
    const { projects, branches } = this.#dependencies;
    const { folder } = projects.get(projectId);
    projects.checkHere(projectId);
    const unsent = await branches.listUnsent(folder);
    return { unsent: unsent.length, hasOwnWork: await branches.hasOwnWork(folder) };
  }

  async checkTake(projectId: string): Promise<TakeCheck> {
    const { projects, accounts, provider } = this.#dependencies;
    const { id } = projects.get(projectId);
    const missing = accounts.listFor(id).filter(({ hasKey }) => !hasKey);
    return {
      isSignedIn: await provider.isSignedIn(),
      missingKeys: missing.map(({ name }) => name),
    };
  }

  /** Stops the agents, pushes their work and lets go. If the push fails, nothing has moved. */
  async release(projectId: string): Promise<void> {
    const { projects, supervisor, dalang, branches, sync } = this.#dependencies;
    projects.checkCanRun(projectId);
    projects.setMoving(projectId, true);
    try {
      await dalang.stop(projectId);
      await supervisor.stopProject(projectId);
      projects.release(projectId, await branches.send(projects.get(projectId).folder));
    } finally {
      projects.setMoving(projectId, false);
    }
    await sync.check();
  }

  /** From now on the agents run here. */
  async take(projectId: string, folder: string): Promise<void> {
    const { projects, supervisor, branches, sync } = this.#dependencies;
    // Another computer may have taken it a moment ago.
    await sync.check();
    if (!sync.isCurrent) throw new Refusal('sync_first');
    projects.checkFolder(folder);
    await branches.fetch(folder, projects.findHome(projectId).sent);
    projects.take(projectId, folder);
    supervisor.recover(projectId);
    await sync.check();
  }
}
