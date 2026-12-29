import { randomUUID } from 'node:crypto';
import {
  firstLevels,
  levelsFor,
  serviceActions,
  type Access,
  type Account,
  type SignInScheme,
} from '../../../shared/account';
import { NO_PROJECT } from '../../../shared/account-events';
import type { AccountAction, PermissionLevel } from '../../../shared/permission';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import { AccountList } from './account-list';
import { findRepository } from './find-repository';
import type { ServiceAccess } from './code-host';
import type { KeyStore } from './key-store';
import { readLogin } from './read-login';
import type { Services } from './services';

interface AccountDependencies {
  bus: EventBus;
  keys: KeyStore;
  services: Services;
  /** The address where the project of this folder is, or undefined. */
  findRemote: (folder: string) => Promise<string | undefined>;
}

export type ServiceAddress =
  | { service: 'github' }
  | { service: 'gitlab' | 'ssh'; address: string }
  | { service: 'other'; address: string; scheme: SignInScheme };

interface AccessRef {
  projectId: string;
  accountId: string;
}

/** Accounts at other services, and what each project may do with them. */
export class Accounts {
  readonly #list = new AccountList();
  readonly #dependencies: AccountDependencies;

  constructor(dependencies: AccountDependencies) {
    this.#dependencies = dependencies;
    dependencies.bus.follow(this.#list);
    dependencies.bus.onMerged(() => void this.#forgetKeys());
  }

  list(): Account[] {
    const { keys } = this.#dependencies;
    return this.#list.read().map((account) => ({ ...account, hasKey: keys.has(account.id) }));
  }

  /** Whether it was disconnected, here or on another computer. */
  isGone(accountId: string): boolean {
    return this.#list.listGone().includes(accountId);
  }

  /** The accounts that agents of this project may use. */
  listFor(projectId: string): Account[] {
    return this.list().filter(({ id }) => this.#list.findAccess(projectId, id));
  }

  async connect(name: string, key: string, at: ServiceAddress = { service: 'github' }) {
    const { keys, bus, services } = this.#dependencies;
    if (!keys.isOpen) throw new Refusal('vault_locked');
    const login = await readLogin(services, key, at);
    const isTaken = this.list().some((one) => one.name.toLowerCase() === name.toLowerCase());
    if (isTaken) throw new Refusal('account_name_taken');
    const accountId = randomUUID();
    await keys.set(accountId, key);
    const payload = { accountId, ...at, name, login };
    bus.record({ type: 'account.connected', version: 1, projectId: NO_PROJECT, payload });
  }

  /** The permissions stay, so the new key must belong to the same account. */
  async replaceKey(accountId: string, key: string): Promise<void> {
    const account = this.#get(accountId);
    const { services, keys } = this.#dependencies;
    const login = await readLogin(services, key, account);
    if (login !== account.login) throw new Refusal('other_account');
    // It may have been disconnected in the meantime.
    this.#get(accountId);
    await keys.set(accountId, key);
  }

  async disconnect(accountId: string): Promise<void> {
    const { keys, bus } = this.#dependencies;
    this.#get(accountId);
    await keys.delete(accountId);
    const payload = { accountId };
    bus.record({ type: 'account.disconnected', version: 1, projectId: NO_PROJECT, payload });
  }

  /** Deletes every key. The accounts stay, because other computers may still use them. */
  startOver(): Promise<void> {
    return this.#dependencies.keys.startOver();
  }

  /** `folder` is where the project is here, and `serverFolder` where it may go on a server. */
  async allow(ref: AccessRef, folder: string, serverFolder?: string): Promise<void> {
    const { projectId, accountId } = ref;
    const { service, address } = this.#get(accountId);
    const places = { ssh: serverFolder, other: address, github: undefined, gitlab: undefined };
    const repository = places[service] ?? (await this.#findRepository(folder, address));
    // It may have been disconnected in the meantime.
    this.#get(accountId);
    if (this.#list.findAccess(projectId, accountId)) throw new Refusal('not_allowed');
    const payload = { accountId, repository, levels: firstLevels(service) };
    this.#dependencies.bus.record({ type: 'account.allowed', version: 1, projectId, payload });
  }

  removeAccess({ projectId, accountId }: AccessRef): void {
    this.#getAccess({ projectId, accountId });
    const event = { type: 'account.access_removed', version: 1, projectId } as const;
    this.#dependencies.bus.record({ ...event, payload: { accountId } });
  }

  setLevel(ref: AccessRef, action: AccountAction, level: PermissionLevel): void {
    this.#getAccess(ref);
    const isKnown = serviceActions[this.#get(ref.accountId).service].includes(action);
    if (!isKnown || !levelsFor(action).includes(level)) throw new Refusal('not_allowed');
    const event = { type: 'account.level_set', version: 1, projectId: ref.projectId } as const;
    this.#dependencies.bus.record({
      ...event,
      payload: { accountId: ref.accountId, action, level },
    });
  }

  /** Without the key, what is automatic asks too, so the user knows why it waits. */
  findLevel(ref: AccessRef, action: AccountAction): PermissionLevel {
    const service = this.#list.find(ref.accountId)?.service;
    if (!service || !serviceActions[service].includes(action)) return 'deny';
    const saved = this.#list.findAccess(ref.projectId, ref.accountId)?.levels[action] ?? 'deny';
    // An event from another computer could hold more than a user may choose.
    const level = levelsFor(action).includes(saved) ? saved : 'deny';
    const { keys } = this.#dependencies;
    return level === 'auto' && !(keys.isOpen && keys.has(ref.accountId)) ? 'ask' : level;
  }

  checkOpen(): void {
    if (!this.#dependencies.keys.isOpen) throw new Refusal('vault_locked');
  }

  /** Opens the key for one request, and only in the repository that the project may use. */
  use<Value>(ref: AccessRef, run: (access: ServiceAccess) => Promise<Value>): Promise<Value> {
    const { repository } = this.#getAccess(ref);
    const { address, scheme } = this.#get(ref.accountId);
    const { keys } = this.#dependencies;
    if (!keys.has(ref.accountId)) throw new Refusal('key_missing');
    return keys.use(ref.accountId, (key) => run({ key, address, scheme, repository }));
  }

  /** Of accounts that were disconnected on another computer. */
  async #forgetKeys(): Promise<void> {
    for (const id of this.#list.listGone()) await this.#dependencies.keys.delete(id);
  }

  #get(accountId: string) {
    const account = this.#list.find(accountId);
    if (!account) throw new Refusal('not_found');
    return account;
  }

  #getAccess({ projectId, accountId }: AccessRef): Access {
    const access = this.#list.findAccess(projectId, accountId);
    if (!access) throw new Refusal('not_allowed');
    return access;
  }

  async #findRepository(folder: string, address: string): Promise<string> {
    // A server without a folder has no repository either.
    if (address.startsWith('ssh:')) throw new Refusal('not_allowed');
    const remote = await this.#dependencies.findRemote(folder);
    const repository = remote && findRepository(remote, address);
    if (!repository) throw new Refusal('no_repository_there');
    return repository;
  }
}
