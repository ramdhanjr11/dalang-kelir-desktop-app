import type { Accounts, KeyStore } from '../vault';
import type { AccountKeys, SharedKeys } from './shared-keys';

interface KeyExchangeDependencies {
  keys: KeyStore;
  accounts: Pick<Accounts, 'list'>;
  computerId: string;
}

/**
 * Shares the keys of accounts, if the user switched it on here. Only accounts are looked at, so
 * nothing else that is in the Vault can leave this computer. How this computer reaches a server
 * stays here too: the user confirms each server on each computer.
 */
export class KeyExchange {
  readonly #dependencies: KeyExchangeDependencies;
  /** So the keys are not opened again when nothing happened. */
  #hasChanged = true;

  constructor(dependencies: KeyExchangeDependencies) {
    this.#dependencies = dependencies;
    dependencies.keys.onChange(() => {
      this.#hasChanged = true;
    });
  }

  async run(shared: SharedKeys, isOn: boolean): Promise<void> {
    const { computerId } = this.#dependencies;
    if (!isOn) {
      await shared.remove(computerId);
      return;
    }
    await this.#fillIn(shared);
    if (!this.#hasChanged && (await shared.has(computerId))) return;
    this.#hasChanged = false;
    try {
      await shared.upload(computerId, await this.#readAll());
    } catch (error) {
      this.#hasChanged = true;
      throw error;
    }
  }

  /** A key that is already here stays, because it may be newer. */
  async #fillIn(shared: SharedKeys): Promise<void> {
    const { keys, accounts, computerId } = this.#dependencies;
    const missing = accounts.list().filter((one) => !one.hasKey && one.service !== 'ssh');
    if (missing.length === 0) return;
    const found = await shared.download(computerId);
    for (const { id } of missing) if (found[id]) await keys.set(id, found[id]);
  }

  async #readAll(): Promise<AccountKeys> {
    const { keys, accounts } = this.#dependencies;
    const found: AccountKeys = {};
    for (const { id } of accounts.list().filter((one) => one.hasKey && one.service !== 'ssh')) {
      await keys.use(id, (key) => {
        found[id] = key;
        return Promise.resolve();
      });
    }
    return found;
  }
}
