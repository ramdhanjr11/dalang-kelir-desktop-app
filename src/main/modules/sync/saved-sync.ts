import { z } from 'zod';
import type { KeyStore } from '../vault';

const ID = 'sync';
const keySchema = z.base64().transform((text): Buffer => Buffer.from(text, 'base64'));
const savedSchema = z.object({
  secret: z.string(),
  refreshToken: z.string(),
  key: keySchema,
  /** Made here, but perhaps not yet in use because the app closed in between. */
  nextKey: keySchema.optional(),
  /** Whether the keys of accounts leave this computer too. Off until the user switches it on. */
  sharesKeys: z.boolean().optional(),
});
export type Saved = z.infer<typeof savedSchema>;

/** Everything that opens the shared data. It is in the Vault, like the keys of accounts. */
export class SavedSync {
  readonly #keys: KeyStore;

  constructor(keys: KeyStore) {
    this.#keys = keys;
  }

  get exists(): boolean {
    return this.#keys.has(ID);
  }

  get isOpen(): boolean {
    return this.#keys.isOpen;
  }

  read(): Promise<Saved> {
    return this.#keys.use(ID, (text) => Promise.resolve(savedSchema.parse(JSON.parse(text))));
  }

  save({ key, nextKey, ...saved }: Saved): Promise<void> {
    const keys = {
      key: key.toString('base64'),
      ...(nextKey && { nextKey: nextKey.toString('base64') }),
    };
    return this.#keys.set(ID, JSON.stringify({ ...saved, ...keys }));
  }

  /** The key that opens the shared data now. Finishes a change of the key that was interrupted. */
  async findKey(
    { nextKey, ...saved }: Saved,
    isRight: (key: Buffer) => Promise<boolean>,
  ): Promise<Buffer | undefined> {
    if (nextKey && (await isRight(nextKey))) {
      await this.save({ ...saved, key: nextKey });
      return nextKey;
    }
    return (await isRight(saved.key)) ? saved.key : undefined;
  }

  delete(): Promise<void> {
    return this.#keys.delete(ID);
  }
}
