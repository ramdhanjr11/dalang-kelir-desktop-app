import { randomBytes } from 'node:crypto';
import { NO_PROJECT } from '../../../shared/account-events';
import type { SyncState } from '../../../shared/sync';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import type { KeyStore } from '../vault';
import type { OpenDrive } from './drive.adapter';
import { exchangeEvents } from './exchange-events';
import type { Google, GoogleAccess } from './google-sign-in.adapter';
import { readRecoveryKey, writeRecoveryKey } from './recovery-key';
import { SavedSync, type Saved } from './saved-sync';
import { SyncNotes } from './sync-notes';
import { SyncSpace, type KnownComputer } from './sync-space';

export interface SyncDependencies {
  bus: EventBus;
  keys: KeyStore;
  google: Google;
  openDrive: OpenDrive;
  /** The name of this computer. */
  name: string;
}

type Seen = Pick<SyncState, 'status' | 'syncedAt'> & { computers: KnownComputer[] };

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
  #seen: Seen = { status: 'checking', computers: [] };
  #signIn: AbortController | undefined;
  #onChange: () => void = () => undefined;
  /** One thing at a time, because two of them could change the same files. */
  #last: Promise<unknown> = Promise.resolve();
  #checking: Promise<void> | undefined;

  constructor(dependencies: SyncDependencies) {
    this.#dependencies = dependencies;
    this.#saved = new SavedSync(dependencies.keys);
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
    const access = { secret, refreshToken: await this.#askToSignIn(secret) };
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
    const access = { secret, refreshToken: await this.#askToSignIn(secret) };
    await this.#queue(() => this.#enter({ ...access, key }));
  }

  /** Google ends a sign-in from time to time. */
  async signInAgain(): Promise<void> {
    const saved = await this.#saved.read();
    const access = { ...saved, refreshToken: await this.#askToSignIn(saved.secret) };
    await this.#queue(async () => {
      // Another Google account has nothing there, and must not replace the right one.
      if (!(await (await this.#openSpace(access)).exists())) throw new Refusal('sync_missing');
      await this.#saved.save(access);
      await this.#check();
    });
  }

  cancelSignIn(): void {
    this.#signIn?.abort();
  }

  /** After another computer was removed, and with it the key that it knew. */
  async enterNewKey(text: string): Promise<void> {
    const { key, secret } = readRecoveryKey(text);
    const { refreshToken } = await this.#saved.read();
    await this.#queue(() => this.#enter({ key, secret, refreshToken }));
  }

  async writeRecoveryKey(): Promise<string> {
    return writeRecoveryKey(await this.#saved.read());
  }

  /** The removed computer still has the old key, so everything gets a new one. */
  removeComputer(id: string): Promise<void> {
    if (id === this.#computer.id) throw new Refusal('not_allowed');
    return this.#queue(async () => {
      const saved = await this.#saved.read();
      const space = await this.#openSpace(saved);
      const key = await this.#findKey(saved, space);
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
        await (await this.#openSpace(saved)).removeComputer(this.#computer.id);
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
      const key = await this.#findKey(saved, space);
      if (key) await this.#exchange(space, key);
      else this.#show({ status: 'key_changed', computers: [] });
    } catch (error) {
      if (!(error instanceof Refusal)) console.error('The computers could not be synced.', error);
      const reason = error instanceof Refusal ? error.reason : 'failed';
      const status = reason in states ? states[reason as keyof typeof states] : 'offline';
      this.#show({ status, computers: [], syncedAt: this.#seen.syncedAt });
    }
  }

  async #exchange(space: SyncSpace, key: Buffer): Promise<void> {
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
    this.#show({
      status: hasNewer ? 'outdated' : 'ready',
      computers: isListed ? computers : [...computers, this.#computer],
      syncedAt: new Date().toISOString(),
    });
  }

  async #enter(saved: Saved): Promise<void> {
    const space = await this.#openSpace(saved);
    if (!(await space.isOpenedBy(saved.key))) throw new Refusal('other_recovery_key');
    await this.#saved.save(saved);
    await this.#check();
  }

  /** Finishes a change of the key that was interrupted. */
  async #findKey(saved: Saved, space: SyncSpace): Promise<Buffer | undefined> {
    const { nextKey, ...others } = saved;
    if (nextKey && (await space.isOpenedBy(nextKey))) {
      await this.#saved.save({ ...others, key: nextKey });
      return nextKey;
    }
    return (await space.isOpenedBy(saved.key)) ? saved.key : undefined;
  }

  async #openSpace(access: GoogleAccess): Promise<SyncSpace> {
    const { google, openDrive } = this.#dependencies;
    return new SyncSpace(openDrive(await google.getToken(access)));
  }

  #askToSignIn(secret: string): Promise<string> {
    this.cancelSignIn();
    this.#signIn = new AbortController();
    return this.#dependencies.google.signIn(secret, this.#signIn.signal);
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
