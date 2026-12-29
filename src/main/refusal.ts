import type { RefusalReason } from '../shared/api';

/** An expected "no" that the user gets to read, unlike a bug. */
export class Refusal extends Error {
  constructor(readonly reason: RefusalReason) {
    super(reason);
    this.name = 'Refusal';
  }
}
