import { randomBytes } from 'node:crypto';
import type { SyncState } from '../../../shared/sync';
import { Refusal } from '../../refusal';
import type { KeyStore } from '../vault';
import type { OpenDrive } from './drive.adapter';
import type { Google, GoogleAccess } from './google-sign-in.adapter';
import { readRecoveryKey, writeRecoveryKey } from './recovery-key';
import { SavedSync, type Saved } from './saved-sync';
import { SyncSpace, type KnownComputer } from './sync-space';

export interface SyncDependencies {
  keys: KeyStore;
  google: Google;
  openDrive: OpenDrive;
  /** This one, as the others will see it. */
  computer: KnownComputer;
}

type Seen = Pick<SyncState, 'status'> & { computers: KnownComputer[] };

/** What the state is when a check ends with one of these. */
const states = {
  google_signed_out: 'signed_out',
  sync_missing: 'missing',
} as const;

/** Connects this computer with the others of the same user. */
export class Sync {
  readonly #dependencies: SyncDependencies;
  readonly #saved: SavedSync;
  #seen: Seen = { status: 'checking', computers: [] };
  #signIn: AbortController | undefined;
  #onChange: () => void = () => undefined;

  constructor(dependencies: SyncDependencies) {
    this.#dependencies = dependencies;
    this.#saved = new SavedSync(dependencies.keys);
  }

  onChange(listener: () => void): void {
    this.#onChange = listener;
  }

  read(): SyncState {
    if (!this.#saved.isOpen) return { status: 'locked', computers: [] };
    if (!this.#saved.exists) return { status: 'off', computers: [] };
    const { status, computers } = this.#seen;
    const mark = (one: KnownComputer) => ({ ...one, isThis: one.id === this.#computer.id });
    return { status, computers: computers.map(mark) };
  }

  /** Looks at Google Drive. What is wrong there becomes the state and is not an error. */
  async check(): Promise<void> {
    if (!this.#saved.isOpen || !this.#saved.exists) return;
    try {
      const saved = await this.#saved.read();
      const space = await this.#openSpace(saved);
      const key = await this.#findKey(saved, space);
      if (!key) this.#show({ status: 'key_changed', computers: [] });
      else this.#show({ status: 'ready', computers: await this.#listComputers(space, key) });
    } catch (error) {
      if (!(error instanceof Refusal)) console.error('Sync could not be checked.', error);
      const reason = error instanceof Refusal ? error.reason : 'failed';
      const status = reason in states ? states[reason as keyof typeof states] : 'offline';
      this.#show({ status, computers: [] });
    }
  }

  /** On the first computer. */
  async start(secret: string): Promise<void> {
    this.#checkOff();
    const access = { secret, refreshToken: await this.#askToSignIn(secret) };
    const space = await this.#openSpace(access);
    if (await space.exists()) throw new Refusal('sync_exists');
    const key = randomBytes(32);
    // Saved first, so there is never data that nobody has the key of.
    await this.#saved.save({ ...access, key });
    try {
      await space.setKey(key);
    } finally {
      await this.check();
    }
  }

  /** On every other computer. */
  async join(text: string): Promise<void> {
    this.#checkOff();
    const { key, secret } = readRecoveryKey(text);
    const access = { secret, refreshToken: await this.#askToSignIn(secret) };
    await this.#enter({ ...access, key });
  }

  /** Google ends a sign-in from time to time. */
  async signInAgain(): Promise<void> {
    const saved = await this.#saved.read();
    const access = { ...saved, refreshToken: await this.#askToSignIn(saved.secret) };
    // Another Google account has nothing there, and must not replace the right one.
    if (!(await (await this.#openSpace(access)).exists())) throw new Refusal('sync_missing');
    await this.#saved.save(access);
    await this.check();
  }

  cancelSignIn(): void {
    this.#signIn?.abort();
  }

  /** After another computer was removed, and with it the key that it knew. */
  async enterNewKey(text: string): Promise<void> {
    const { key, secret } = readRecoveryKey(text);
    const { refreshToken } = await this.#saved.read();
    await this.#enter({ key, secret, refreshToken });
  }

  async writeRecoveryKey(): Promise<string> {
    return writeRecoveryKey(await this.#saved.read());
  }

  /** The removed computer still has the old key, so everything gets a new one. */
  async removeComputer(id: string): Promise<void> {
    if (id === this.#computer.id) throw new Refusal('not_allowed');
    const saved = await this.#saved.read();
    const space = await this.#openSpace(saved);
    const key = await this.#findKey(saved, space);
    if (!key) throw new Refusal('other_recovery_key');
    const computers = await space.listComputers(key);
    if (!computers.some((computer) => computer.id === id)) throw new Refusal('not_found');
    const nextKey = randomBytes(32);
    await this.#saved.save({ ...saved, key, nextKey });
    await space.setKey(nextKey);
    await space.removeComputer(id);
    for (const computer of computers) {
      if (computer.id !== id) await space.saveComputer(computer, nextKey);
    }
    await this.check();
  }

  /** The shared data stays for the other computers. */
  async leave(): Promise<void> {
    const saved = await this.#saved.read();
    try {
      await (await this.#openSpace(saved)).removeComputer(this.#computer.id);
    } catch (error) {
      // Without a connection it stays in the list of the others, where they can remove it.
      if (!(error instanceof Refusal)) throw error;
    }
    await this.#saved.delete();
    this.#show({ status: 'checking', computers: [] });
  }

  get #computer(): KnownComputer {
    return this.#dependencies.computer;
  }

  #checkOff(): void {
    if (!this.#saved.isOpen) throw new Refusal('vault_locked');
    if (this.#saved.exists) throw new Refusal('not_allowed');
  }

  async #enter(saved: Saved): Promise<void> {
    const space = await this.#openSpace(saved);
    if (!(await space.isOpenedBy(saved.key))) throw new Refusal('other_recovery_key');
    await this.#saved.save(saved);
    await this.check();
  }

  /** Adds this computer if it is not there, for example because the connection broke. */
  async #listComputers(space: SyncSpace, key: Buffer): Promise<KnownComputer[]> {
    const computers = await space.listComputers(key);
    if (computers.some(({ id }) => id === this.#computer.id)) return computers;
    await space.saveComputer(this.#computer, key);
    return [...computers, this.#computer];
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
}
