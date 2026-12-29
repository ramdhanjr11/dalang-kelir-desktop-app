import { randomUUID } from 'node:crypto';
import { NO_PROJECT } from '../../../shared/account-events';
import type { AccountState, SavedAccount } from '../../../shared/backup';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import type { Accounts } from './accounts';
import type { KeyStore } from './key-store';

interface CopyDependencies {
  bus: EventBus;
  keys: KeyStore;
  accounts: Accounts;
}

/** Copies accounts with their keys to a backup and back. A server over SSH is never part of it. */
export class AccountCopies {
  readonly #dependencies: CopyDependencies;

  constructor(dependencies: CopyDependencies) {
    this.#dependencies = dependencies;
  }

  /** The Vault has to be open. */
  async read(): Promise<SavedAccount[]> {
    const { keys, accounts } = this.#dependencies;
    accounts.checkOpen();
    const copies: SavedAccount[] = [];
    for (const { hasKey, service, id, address, scheme, name, login } of accounts.list()) {
      if (!hasKey || service === 'ssh') continue;
      await keys.use(id, (key) => {
        copies.push({ id, service, address, scheme, name, login, key });
        return Promise.resolve();
      });
    }
    return copies;
  }

  describe(saved: SavedAccount): AccountState {
    const existing = this.#find(saved);
    if (!existing) return 'new';
    return existing.hasKey ? 'has_key' : 'needs_key';
  }

  /** A key that is already here may be newer, so it only changes when the user wants that. */
  async write(copies: SavedAccount[], isReplacing: boolean): Promise<void> {
    const { keys, accounts, bus } = this.#dependencies;
    accounts.checkOpen();
    for (const saved of copies) {
      const existing = this.#find(saved);
      if (existing?.hasKey && !isReplacing) continue;
      const { key, id, ...account } = saved;
      // An account that was disconnected everywhere never comes back under its old id.
      const accountId = existing?.id ?? (accounts.isGone(id) ? randomUUID() : id);
      await keys.set(accountId, key);
      if (existing) continue;
      const payload = { ...account, accountId, name: this.#findFreeName(saved.name) };
      bus.record({ type: 'account.connected', version: 1, projectId: NO_PROJECT, payload });
    }
  }

  #find({ id, service, address, login }: SavedAccount) {
    const found = this.#dependencies.accounts.list();
    const isSame = (one: (typeof found)[number]) =>
      one.service === service && one.address === address && one.login === login;
    const known = found.find((one) => one.id === id);
    // The id alone is not enough: a key must never go to another address.
    if (known && !isSame(known)) throw new Refusal('not_a_backup');
    // Several keys of one other service look the same, so there only the id counts.
    return known ?? (service === 'other' ? undefined : found.find(isSame));
  }

  #findFreeName(name: string): string {
    const names = this.#dependencies.accounts.list().map((one) => one.name.toLowerCase());
    let free = name;
    for (let count = 2; names.includes(free.toLowerCase()); count += 1) {
      free = `${name.slice(0, 55)} ${String(count)}`;
    }
    return free;
  }
}
