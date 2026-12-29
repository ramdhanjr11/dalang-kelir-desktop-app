import { createHmac } from 'node:crypto';
import { z } from 'zod';
import { seal, sealedSchema, unseal } from '../../platform/seal';
import type { CloudFile, CloudFiles } from './drive.adapter';
import { createKeyId } from './key-id';

const NAME = /^keys\.([\w-]+)\.([\w-]+)\.(\w+)\.json$/;
const contentSchema = z.record(z.string(), z.string());
/** The keys of accounts, by the id of the account. */
export type AccountKeys = z.infer<typeof contentSchema>;

interface KeysFile extends CloudFile {
  computerId: string;
}

/** The keys of accounts in the cloud. Each computer that shares them has one file. */
export class SharedKeys {
  readonly #files: CloudFiles;
  readonly #key: Buffer;

  constructor(files: CloudFiles, key: Buffer) {
    this.#files = files;
    this.#key = key;
  }

  async has(computerId: string): Promise<boolean> {
    return (await this.#list()).some((file) => file.computerId === computerId);
  }

  /** What the other computers share. */
  async download(computerId: string): Promise<AccountKeys> {
    const files = (await this.#list()).filter((file) => file.computerId !== computerId);
    const read = files.map(async ({ id, name }) => {
      const sealed = sealedSchema.parse(JSON.parse(await this.#files.read(id)));
      return contentSchema.parse(JSON.parse(unseal(sealed, this.#key, name)));
    });
    return Object.assign({}, ...(await Promise.all(read))) as AccountKeys;
  }

  /** Writes only what changed. The new file comes first, so there is never none. */
  async upload(computerId: string, keys: AccountKeys): Promise<void> {
    const text = JSON.stringify(keys);
    // Made with the key, so nobody else can check a guess against it.
    const mark = createHmac('sha256', this.#key).update(text).digest('hex').slice(0, 12);
    const name = `keys.${createKeyId(this.#key)}.${computerId}.${mark}.json`;
    const own = (await this.#list()).filter((file) => file.computerId === computerId);
    if (!own.some((file) => file.name === name)) {
      await this.#files.write(name, JSON.stringify(seal(text, this.#key, name)));
    }
    for (const file of own) if (file.name !== name) await this.#files.remove(file.id);
  }

  async remove(computerId: string): Promise<void> {
    for (const file of await this.#list()) {
      if (file.computerId === computerId) await this.#files.remove(file.id);
    }
  }

  async #list(): Promise<KeysFile[]> {
    const own = createKeyId(this.#key);
    return (await this.#files.list()).flatMap((file) => {
      const [, keyId, computerId] = NAME.exec(file.name) ?? [];
      return computerId && keyId === own ? [{ ...file, computerId }] : [];
    });
  }
}
