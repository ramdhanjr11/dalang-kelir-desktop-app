import { createHash } from 'node:crypto';
import { z } from 'zod';
import { appEventSchema, type AppEvent } from '../../../shared/events';
import type { EventBus } from '../../platform/event-bus';
import { seal, sealedSchema, unseal } from '../../platform/seal';
import { Refusal } from '../../refusal';
import type { CloudFile, CloudFiles } from './drive.adapter';

/** How many events are in one file. Only the last file of a computer is still growing. */
export const PART_SIZE = 200;
const NAME = /^log\.([\w-]+)\.([\w-]+)\.(\d+)\.(\d+)\.json$/;

interface LogFile extends CloudFile {
  /** Tells which key opens it. The key cannot be found from this. */
  keyId: string;
  computerId: string;
  part: number;
  /** How many events are in it. A new count is a new file, so a file never changes. */
  count: number;
}

export interface Download {
  events: AppEvent[];
  /** Another computer has a newer app that saves something this one cannot read. */
  hasNewer: boolean;
}

const createKeyId = (key: Buffer) =>
  createHash('sha256').update('dalang-kelir').update(key).digest('hex').slice(0, 12);

const nameOf = ({ keyId, computerId, part, count }: Omit<LogFile, keyof CloudFile>) =>
  ['log', keyId, computerId, part, count, 'json'].join('.');

function readName(file: CloudFile): LogFile[] {
  const [, keyId, computerId, part, count] = NAME.exec(file.name) ?? [];
  if (!keyId || !computerId) return [];
  return [{ ...file, keyId, computerId, part: Number(part), count: Number(count) }];
}

/** The newest file of every part, in order. Stops where one is missing. */
function chooseParts(files: LogFile[], computerId: string): LogFile[] {
  const newest: LogFile[] = [];
  files
    .filter((file) => file.computerId === computerId)
    .sort((one, other) => one.count - other.count)
    .forEach((file) => {
      newest[file.part] = file;
    });
  const end = newest.findIndex((file) => (file as LogFile | undefined) === undefined);
  return end === -1 ? newest : newest.slice(0, end);
}

const countIn = (parts: LogFile[]) =>
  parts.reduce((sum, { part, count }) => Math.max(sum, part * PART_SIZE + count), 0);

/** The events of every computer in the cloud. Each computer adds only its own. */
export class SharedLog {
  readonly #files: CloudFiles;
  readonly #key: Buffer;
  readonly #keyId: string;

  constructor(files: CloudFiles, key: Buffer) {
    this.#files = files;
    this.#key = key;
    this.#keyId = createKeyId(key);
  }

  /** How many events of this computer the others can already read. */
  async countSent(computerId: string): Promise<number> {
    return countIn(chooseParts(await this.#list(), computerId));
  }

  /** Reads what is not here yet. */
  async download(saved: EventBus['saved']): Promise<Download> {
    const files = await this.#list();
    const result: Download = { events: [], hasNewer: false };
    for (const computerId of new Set(files.map((file) => file.computerId))) {
      const known = saved.count(computerId);
      const parts = chooseParts(files, computerId);
      const missing = parts.filter(({ part, count }) => part * PART_SIZE + count > known);
      for (const file of missing) {
        const start = Math.max(0, known - file.part * PART_SIZE);
        const read = this.#check(file, (await this.#read(file)).slice(start));
        result.events.push(...read.events);
        if (!read.hasNewer) continue;
        result.hasNewer = true;
        break;
      }
    }
    return result;
  }

  /** Adds the events of this computer that the others cannot read yet. */
  async upload({ deviceId: computerId, count, readPart }: EventBus['saved']): Promise<void> {
    const total = count(computerId);
    const own = (await this.#list()).filter((file) => file.computerId === computerId);
    for (let part = 0; part * PART_SIZE < total; part += 1) {
      const start = part * PART_SIZE;
      const size = Math.min(PART_SIZE, total - start);
      const earlier = own.filter((file) => file.part === part);
      if (!earlier.some((file) => file.count >= size)) {
        const place = { keyId: this.#keyId, computerId, part, count: size };
        await this.#write(place, readPart(computerId, { start, size }));
      }
      for (const file of earlier) if (file.count < size) await this.#files.remove(file.id);
    }
  }

  /** Makes everything readable with another key too, also what lost computers wrote. */
  async copyTo(key: Buffer): Promise<void> {
    const other = new SharedLog(this.#files, key);
    const files = await this.#list();
    for (const computerId of new Set(files.map((file) => file.computerId))) {
      for (const file of chooseParts(files, computerId)) {
        await other.#write({ ...file, keyId: other.#keyId }, await this.#read(file));
      }
    }
  }

  /** Removes what another key opens. */
  async removeOthers(): Promise<void> {
    const files = (await this.#files.list()).flatMap(readName);
    for (const file of files) if (file.keyId !== this.#keyId) await this.#files.remove(file.id);
  }

  async #list(): Promise<LogFile[]> {
    const files = (await this.#files.list()).flatMap(readName);
    return files.filter(({ keyId }) => keyId === this.#keyId);
  }

  async #read({ id, name }: LogFile): Promise<unknown[]> {
    const text = unseal(
      sealedSchema.parse(JSON.parse(await this.#files.read(id))),
      this.#key,
      name,
    );
    return z.array(z.unknown()).parse(JSON.parse(text));
  }

  async #write(place: Omit<LogFile, keyof CloudFile>, events: unknown[]): Promise<void> {
    const name = nameOf(place);
    await this.#files.write(name, JSON.stringify(seal(JSON.stringify(events), this.#key, name)));
  }

  /** Takes events up to the first one that this version of the app does not know. */
  #check({ computerId }: LogFile, content: unknown[]): Download {
    const events: AppEvent[] = [];
    for (const one of content) {
      const { success, data } = appEventSchema.safeParse(one);
      if (!success) return { events, hasNewer: true };
      if (data.deviceId !== computerId) throw new Refusal('failed');
      events.push(data);
    }
    return { events, hasNewer: false };
  }
}
