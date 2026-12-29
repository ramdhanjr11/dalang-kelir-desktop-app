import { NO_PROJECT } from '../../../shared/account-events';
import type { SyncState } from '../../../shared/sync';
import type { EventBus } from '../../platform/event-bus';
import type { Accounts, KeyStore } from '../vault';
import { exchangeEvents } from './exchange-events';
import { KeyExchange } from './key-exchange';
import type { SyncNotes } from './sync-notes';
import type { KnownComputer, SyncSpace } from './sync-space';

/** After this long without an answer, agents do not start until the next sync. */
const FRESH_FOR = 10 * 60_000;

interface RoundDependencies {
  bus: EventBus;
  keys: KeyStore;
  accounts: Pick<Accounts, 'list'>;
  notes: SyncNotes;
  computer: KnownComputer;
}

export type Seen = Pick<SyncState, 'status' | 'syncedAt' | 'sharesKeys'> & {
  computers: KnownComputer[];
};

/** One exchange of everything with the other computers. */
export class SyncRound {
  onFirst: () => void = () => undefined;
  readonly #dependencies: RoundDependencies;
  readonly #keyExchange: KeyExchange;
  /** When this computer last knew everything the others did. */
  #currentAt = 0;

  constructor(dependencies: RoundDependencies) {
    this.#dependencies = dependencies;
    this.#keyExchange = new KeyExchange({ ...dependencies, computerId: dependencies.computer.id });
  }

  get isFresh(): boolean {
    return Date.now() - this.#currentAt < FRESH_FOR;
  }

  async run(space: SyncSpace, key: Buffer, sharesKeys: boolean): Promise<Seen> {
    const { bus, computer } = this.#dependencies;
    this.#saveName();
    const computers = await space.listComputers(key);
    // It is missing after the connection broke, for example.
    const isListed = computers.some(({ id }) => id === computer.id);
    if (!isListed) await space.saveComputer(computer, key);
    const { hasNewer } = await exchangeEvents(space.openLog(key), bus);
    // What a newer app saved could be that it took a project.
    if (!hasNewer) this.#markCurrent();
    await this.#keyExchange.run(space.openKeys(key), sharesKeys);
    return {
      status: hasNewer ? 'outdated' : 'ready',
      computers: isListed ? computers : [...computers, computer],
      syncedAt: new Date().toISOString(),
      sharesKeys,
    };
  }

  #saveName(): void {
    const { bus, notes, computer } = this.#dependencies;
    const { id, name } = computer;
    if (notes.findName(id) === name) return;
    bus.record({ type: 'computer.named', version: 1, projectId: NO_PROJECT, payload: { name } });
  }

  #markCurrent(): void {
    const isFirst = this.#currentAt === 0;
    this.#currentAt = Date.now();
    if (isFirst) this.onFirst();
  }
}
