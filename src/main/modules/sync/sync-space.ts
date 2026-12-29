import { z } from 'zod';
import { seal, sealedSchema, unseal } from '../../platform/seal';
import { Refusal } from '../../refusal';
import type { CloudFile, CloudFiles } from './drive.adapter';

const HEADER = 'sync.json';
const CHECK = 'dalang-kelir';
const COMPUTER = /^computer-([\w-]+)\.json$/;

const headerSchema = z.object({ version: z.literal(1), check: sealedSchema });
const computerSchema = z.object({ name: z.string() });

/** One computer as the others see it. */
export interface KnownComputer {
  id: string;
  name: string;
}

const fileOf = (id: string) => `computer-${id}.json`;
const labelOf = (id: string) => `computer:${id}`;

function isOpenedBy(text: string, key: Buffer): boolean {
  const { check } = headerSchema.parse(JSON.parse(text));
  try {
    return unseal(check, key, CHECK) === CHECK;
  } catch {
    return false;
  }
}

/** What the computers of one user share. Google only sees which files there are. */
export class SyncSpace {
  readonly #files: CloudFiles;

  constructor(files: CloudFiles) {
    this.#files = files;
  }

  async exists(): Promise<boolean> {
    return (await this.#find(HEADER)) !== undefined;
  }

  /** Whether this key opens what is there. Refuses when nothing is there. */
  async isOpenedBy(key: Buffer): Promise<boolean> {
    const header = await this.#find(HEADER);
    if (!header) throw new Refusal('sync_missing');
    return isOpenedBy(await this.#files.read(header.id), key);
  }

  /** From now on only this key opens it. */
  async setKey(key: Buffer): Promise<void> {
    await this.#write(HEADER, { version: 1, check: seal(CHECK, key, CHECK) });
  }

  /** Leaves out computers that were saved with another key. */
  async listComputers(key: Buffer): Promise<KnownComputer[]> {
    const files = await this.#files.list();
    const found = files.flatMap((file) => {
      const id = COMPUTER.exec(file.name)?.[1];
      return id ? [{ file, id }] : [];
    });
    const read = found.map(({ file, id }) => this.#readComputer(file, { id, key }));
    return (await Promise.all(read)).flatMap((computer) => computer ?? []);
  }

  async saveComputer({ id, name }: KnownComputer, key: Buffer): Promise<void> {
    await this.#write(fileOf(id), seal(JSON.stringify({ name }), key, labelOf(id)));
  }

  async removeComputer(id: string): Promise<void> {
    const file = await this.#find(fileOf(id));
    if (file) await this.#files.remove(file.id);
  }

  async #readComputer(
    file: CloudFile,
    { id, key }: { id: string; key: Buffer },
  ): Promise<KnownComputer | undefined> {
    const sealed = sealedSchema.parse(JSON.parse(await this.#files.read(file.id)));
    try {
      return { id, ...computerSchema.parse(JSON.parse(unseal(sealed, key, labelOf(id)))) };
    } catch {
      return undefined;
    }
  }

  async #find(name: string): Promise<CloudFile | undefined> {
    return (await this.#files.list()).find((file) => file.name === name);
  }

  async #write(name: string, content: unknown): Promise<void> {
    await this.#files.write(name, JSON.stringify(content), (await this.#find(name))?.id);
  }
}
