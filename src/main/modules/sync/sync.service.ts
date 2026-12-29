import { randomBytes } from 'node:crypto';
import { NO_PROJECT } from '../../../shared/account-events';
import type { SyncState } from '../../../shared/sync';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import type { Accounts, KeyStore } from '../vault';
import type { OpenDrive } from './drive.adapter';
import { exchangeEvents } from './exchange-events';
import type { Google, GoogleAccess } from './google-sign-in.adapter';
import { KeyExchange } from './key-exchange';
import { readRecoveryKey, writeRecoveryKey } from './recovery-key';
import { SavedSync, type Saved } from './saved-sync';
import { SignIn } from './sign-in';
import { SyncNotes } from './sync-notes';
import { SyncSpace, type KnownComputer } from './sync-space';

export interface SyncDependencies {
  bus: EventBus;
  keys: KeyStore;
  accounts: Pick<Accounts, 'list'>;
  google: Google;
  openDrive: OpenDrive;
  /** The name of this computer. */
  name: string;
}

type Seen = Pick<SyncState, 'status' | 'syncedAt' | 'sharesKeys'> & { computers: KnownComputer[] };

type Shared = Required<Pick<SyncState, 'sharesKeys'>> & { key: Buffer };

/** What the state is when a check ends with one of these. */
const states = {
  google_signed_out: 'signed_out',
  sync_missing: 'missing',
} as const;

/** Keeps this computer the same as the others of its user. */
export class Sync {
  readonly notes = new SyncNotes();
  readonly #dependencies: SyncDependencies;
  readonly #saved: SavedSync;
  readonly #keyExchange: KeyExchange;
  #seen: Seen = { status: 'checking', computers: [] };
  readonly #signIn: SignIn;
  #onChange: () => void = () => undefined;
  /** One thing at a time, because two of them could change the same files. */
  #last: Promise<unknown> = Promise.resolve();
  #checking: Promise<void> | undefined;

  constructor(dependencies: SyncDependencies) {
    this.#dependencies = dependencies;
    this.#saved = new SavedSync(dependencies.keys);
    this.#signIn = new SignIn(dependencies.google);
    this.#keyExchange = new KeyExchange({ ...dependencies, computerId: this.#computer.id });
    dependencies.bus.follow(this.notes);
  }

  onChange(listener: () => void): void {
    this.#onChange = listener;
  }

  read(): SyncState {
    if (!this.#saved.isOpen) return { status: 'locked', computers: [] };
    if (!this.#saved.exists) return { status: 'off', computers: [] };
    const mark = (one: KnownComputer) => ({ ...one, isThis: one.id === this.#computer.id });
    return { ...this.#seen, computers: this.#seen.computers.map(mark) };
  }

  /** Syncs now. What is wrong becomes the state and is not an error. */
  check(): Promise<void> {
    this.#checking ??= this.#queue(() => this.#check()).finally(() => {
      this.#checking = undefined;
    });
    return this.#checking;
  }

  /** On the first computer. */
  async start(secret: string): Promise<void> {
    this.#checkOff();
    const access = { secret, refreshToken: await this.#signIn.ask(secret) };
    await this.#queue(async () => {
      const space = await this.#openSpace(access);
      if (await space.exists()) throw new Refusal('sync_exists');
      const key = randomBytes(32);
      // Saved first, so there is never data that nobody has the key of.
      await this.#saved.save({ ...access, key });
      try {
        await space.setKey(key);
      } finally {
        await this.#check();
      }
    });
  }

  /** On every other computer. */
  async join(text: string): Promise<void> {
    this.#checkOff();
    const { key, secret } = readRecoveryKey(text);
    const access = { secret, refreshToken: await this.#signIn.ask(secret) };
    await this.#queue(() => this.#enter({ ...access, key }));
  }

  /** Google ends a sign-in from time to time. */
  async signInAgain(): Promise<void> {
    const saved = await this.#saved.read();
    const access = { ...saved, refreshToken: await this.#signIn.ask(saved.secret) };
    await this.#queue(async () => {
      // Another Google account has nothing there, and must not replace the right one.
      if (!(await (await this.#openSpace(access)).exists())) throw new Refusal('sync_missing');
      await this.#saved.save(access);
      await this.#check();
    });
  }

  cancelSignIn(): void {
    this.#signIn.cancel();
  }

  /** After another computer was removed, and with it the key that it knew. */
  async enterNewKey(text: string): Promise<void> {
    const { key, secret } = readRecoveryKey(text);
    const { refreshToken, sharesKeys } = await this.#saved.read();
    await this.#queue(() => this.#enter({ key, secret, refreshToken, sharesKeys }));
  }

  async writeRecoveryKey(): Promise<string> {
    return writeRecoveryKey(await this.#saved.read());
  }

  /** Also puts the keys of accounts in the shared data, or takes those of this computer out. */
  shareKeys(isOn: boolean): Promise<void> {
    return this.#queue(async () => {
      await this.#saved.save({ ...(await this.#saved.read()), sharesKeys: isOn });
      await this.#check();
    });
  }

  /** The removed computer still has the old key, so everything gets a new one. */
  removeComputer(id: string): Promise<void> {
    if (id === this.#computer.id) throw new Refusal('not_allowed');
    return this.#queue(async () => {
      const saved = await this.#saved.read();
      const space = await this.#openSpace(saved);
      const key = await this.#saved.findKey(saved, (one) => space.isOpenedBy(one));
      if (!key) throw new Refusal('other_recovery_key');
      const computers = await space.listComputers(key);
      if (!computers.some((computer) => computer.id === id)) throw new Refusal('not_found');
      const nextKey = randomBytes(32);
      await this.#saved.save({ ...saved, key, nextKey });
      const others = computers.filter((computer) => computer.id !== id);
      await space.changeKey({ key, nextKey, computers: others });
      await space.removeComputer(id);
      await this.#check();
    });
  }

  /** The shared data stays for the other computers. */
  leave(): Promise<void> {
    return this.#queue(async () => {
      const saved = await this.#saved.read();
      try {
        const space = await this.#openSpace(saved);
        await space.openKeys(saved.key).remove(this.#computer.id);
        await space.removeComputer(this.#computer.id);
      } catch (error) {
        // Without a connection it stays in the list of the others, where they can remove it.
        if (!(error instanceof Refusal)) throw error;
      }
      await this.#saved.delete();
      this.#show({ status: 'checking', computers: [] });
    });
  }

  get #computer(): KnownComputer {
    const { bus, name } = this.#dependencies;
    return { id: bus.saved.deviceId, name };
  }

  #checkOff(): void {
    if (!this.#saved.isOpen) throw new Refusal('vault_locked');
    if (this.#saved.exists) throw new Refusal('not_allowed');
  }

  async #check(): Promise<void> {
    if (!this.#saved.isOpen || !this.#saved.exists) return;
    try {
      const saved = await this.#saved.read();
      const space = await this.#openSpace(saved);
      const key = await this.#saved.findKey(saved, (one) => space.isOpenedBy(one));
      if (key) await this.#exchange(space, { key, sharesKeys: saved.sharesKeys === true });
      else this.#show({ status: 'key_changed', computers: [] });
    } catch (error) {
      if (!(error instanceof Refusal)) console.error('The computers could not be synced.', error);
      const reason = error instanceof Refusal ? error.reason : 'failed';
      const status = reason in states ? states[reason as keyof typeof states] : 'offline';
      this.#show({ status, computers: [], syncedAt: this.#seen.syncedAt });
    }
  }

  async #exchange(space: SyncSpace, { key, sharesKeys }: Shared): Promise<void> {
    const { bus } = this.#dependencies;
    const { id, name } = this.#computer;
    if (this.notes.findName(id) !== name) {
      bus.record({ type: 'computer.named', version: 1, projectId: NO_PROJECT, payload: { name } });
    }
    const computers = await space.listComputers(key);
    // It is missing after the connection broke, for example.
    const isListed = computers.some((computer) => computer.id === id);
    if (!isListed) await space.saveComputer(this.#computer, key);
    const { hasNewer } = await exchangeEvents(space.openLog(key), bus);
    await this.#keyExchange.run(space.openKeys(key), sharesKeys);
    this.#show({
      status: hasNewer ? 'outdated' : 'ready',
      computers: isListed ? computers : [...computers, this.#computer],
      syncedAt: new Date().toISOString(),
      sharesKeys,
    });
  }

  async #enter(saved: Saved): Promise<void> {
    const space = await this.#openSpace(saved);
    if (!(await space.isOpenedBy(saved.key))) throw new Refusal('other_recovery_key');
    await this.#saved.save(saved);
    await this.#check();
  }

  async #openSpace(access: GoogleAccess): Promise<SyncSpace> {
    const { google, openDrive } = this.#dependencies;
    return new SyncSpace(openDrive(await google.getToken(access)));
  }

  #show(seen: Seen): void {
    this.#seen = seen;
    this.#onChange();
  }

  #queue<Value>(run: () => Promise<Value>): Promise<Value> {
    const next = this.#last.then(run);
    this.#last = next.catch(() => undefined);
    return next;
  }
}
