import { z } from 'zod';
import type { VaultStatus } from '../../../shared/vault';
import type { KeyFile } from '../../platform/key-file';
import { createSalt, deriveKey, seal, sealedSchema, unseal } from '../../platform/seal';
import { Refusal } from '../../refusal';

const contentSchema = z.object({
  version: z.literal(1),
  salt: z.base64(),
  /** Tells the right password from a wrong one, also when there are no keys. */
  check: sealedSchema,
  keys: z.record(z.string(), sealedSchema),
});
type Content = z.infer<typeof contentSchema>;

const CHECK = 'check';
const labelOf = (id: string) => `key:${id}`;

/**
 * The keys of accounts, encrypted with the operating system and with the master password. The
 * password is never saved, so a program that copies the file cannot read a key. Nothing here
 * goes to the event log.
 */
export class KeyStore {
  readonly #file: KeyFile;
  #content: Content | undefined;
  #isUnreadable = false;
  #master: Buffer | undefined;
  readonly #listeners: (() => void)[] = [];
  /** Changes run one after the other, so none of them gets lost. */
  #last: Promise<unknown>;

  constructor(file: KeyFile) {
    this.#file = file;
    this.#last = this.#load();
  }

  onChange(listener: () => void): void {
    this.#listeners.push(listener);
  }

  get isOpen(): boolean {
    return this.#master !== undefined;
  }

  /** Works while the keys are locked too. */
  has(id: string): boolean {
    return this.#content?.keys[id] !== undefined;
  }

  readStatus(): Promise<VaultStatus> {
    return this.#queue(() => {
      if (this.#isUnreadable) return 'unreadable';
      if (!this.#content) return 'empty';
      return this.#master ? 'open' : 'locked';
    });
  }

  create(password: string): Promise<void> {
    return this.#queue(async () => {
      if (this.#content || this.#isUnreadable) throw new Refusal('not_allowed');
      const salt = createSalt();
      const master = await deriveKey(password, salt);
      await this.#save({ version: 1, salt, check: seal(CHECK, master, CHECK), keys: {} });
      this.#master = master;
    }, true);
  }

  unlock(password: string): Promise<void> {
    return this.#queue(async () => {
      if (!this.#content) throw new Refusal('not_found');
      const master = await deriveKey(password, this.#content.salt);
      unseal(this.#content.check, master, CHECK);
      this.#master = master;
    }, true);
  }

  lock(): Promise<void> {
    return this.#queue(() => {
      this.#master?.fill(0);
      this.#master = undefined;
    }, true);
  }

  /** Deletes every key. The only way on without the password. */
  startOver(): Promise<void> {
    return this.#queue(async () => {
      await this.#file.remove();
      this.#content = undefined;
      this.#isUnreadable = false;
      this.#master?.fill(0);
      this.#master = undefined;
    }, true);
  }

  /** Also replaces a key that is already there. */
  set(id: string, key: string): Promise<void> {
    return this.#queue(async () => {
      const { content, master } = this.#open();
      await this.#save({
        ...content,
        keys: { ...content.keys, [id]: seal(key, master, labelOf(id)) },
      });
    }, true);
  }

  /** Works without the password too. */
  delete(id: string): Promise<void> {
    return this.#queue(async () => {
      if (!this.#content?.keys[id]) return;
      const others = Object.entries(this.#content.keys).filter(([other]) => other !== id);
      await this.#save({ ...this.#content, keys: Object.fromEntries(others) });
    }, true);
  }

  /** The only way to a key. It is opened for this one use and must not be kept. */
  async use<Value>(id: string, run: (key: string) => Promise<Value>): Promise<Value> {
    const key = await this.#queue(() => {
      const { content, master } = this.#open();
      const sealed = content.keys[id];
      if (!sealed) throw new Refusal('not_found');
      return unseal(sealed, master, labelOf(id));
    });
    return run(key);
  }

  #open(): { content: Content; master: Buffer } {
    if (!this.#content || !this.#master) throw new Refusal('vault_locked');
    return { content: this.#content, master: this.#master };
  }

  async #load(): Promise<void> {
    try {
      const text = await this.#file.read();
      if (text !== undefined) this.#content = contentSchema.parse(JSON.parse(text));
    } catch {
      // The reason could hold a part of the content, so it is not logged.
      console.error('The file with the keys could not be read.');
      this.#isUnreadable = true;
    }
  }

  async #save(content: Content): Promise<void> {
    await this.#file.write(JSON.stringify(content));
    this.#content = content;
  }

  #queue<Value>(run: () => Value | Promise<Value>, isChange = false): Promise<Value> {
    const next = this.#last.then(run);
    this.#last = next.catch(() => undefined);
    if (!isChange) return next;
    return next.then((value) => {
      this.#listeners.forEach((listener) => {
        listener();
      });
      return value;
    });
  }
}
