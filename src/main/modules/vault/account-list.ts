import { defaultAddresses, type Access, type Account } from '../../../shared/account';
import type { AppEvent } from '../../../shared/events';

/** The log does not know about keys. */
type KnownAccount = Omit<Account, 'hasKey'>;
type StoredAccount = Omit<KnownAccount, 'access'> & { access: Map<string, Access> };

/** Which accounts there are and which projects may use them, built from the event log. */
export class AccountList {
  readonly #accounts = new Map<string, StoredAccount>();
  /** Disconnected ones. Such an id never comes back. */
  readonly #gone = new Set<string>();

  reset(): void {
    this.#accounts.clear();
    this.#gone.clear();
  }

  readonly apply = ({ type, projectId, payload }: AppEvent): void => {
    if (type === 'account.connected') {
      const {
        accountId: id,
        address = defaultAddresses.github,
        scheme = 'bearer',
        ...rest
      } = payload;
      this.#accounts.set(id, { id, address, scheme, ...rest, access: new Map() });
    } else if (type === 'account.disconnected') {
      this.#accounts.delete(payload.accountId);
      this.#gone.add(payload.accountId);
    } else if (type === 'account.allowed') {
      const { accountId, repository, levels } = payload;
      this.#accounts.get(accountId)?.access.set(projectId, { projectId, repository, levels });
    } else if (type === 'account.access_removed') {
      this.#accounts.get(payload.accountId)?.access.delete(projectId);
    } else if (type === 'account.level_set') {
      const { accountId, action, level } = payload;
      const access = this.#accounts.get(accountId)?.access;
      const current = access?.get(projectId);
      if (!current) return;
      access?.set(projectId, { ...current, levels: { ...current.levels, [action]: level } });
    }
  };

  read(): KnownAccount[] {
    return [...this.#accounts.values()].map((account) => ({
      ...account,
      access: [...account.access.values()],
    }));
  }

  listGone(): string[] {
    return [...this.#gone];
  }

  find(accountId: string): KnownAccount | undefined {
    return this.read().find(({ id }) => id === accountId);
  }

  findAccess(projectId: string, accountId: string): Access | undefined {
    return this.#accounts.get(accountId)?.access.get(projectId);
  }
}
