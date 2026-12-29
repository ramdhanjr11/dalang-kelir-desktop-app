/**
 * Turns the totals that sessions report into what is new. A session that goes on later starts
 * with the total it had before, so that part was counted already.
 */
export class CostMeter {
  readonly #totals = new Map<string, number>();
  readonly #sessions = new Map<string, string>();

  /** A task or chat starts again. Which session it goes on with comes later. */
  assign(holder: string): void {
    this.#sessions.delete(holder);
    this.#totals.delete(holder);
  }

  begin(holder: string, sessionId: string): void {
    this.#sessions.set(holder, sessionId);
  }

  /** Returns how much of this total was not counted yet. */
  add(holder: string, total: number): number {
    const session = this.#sessions.get(holder) ?? holder;
    const before = this.#totals.get(session) ?? 0;
    this.#totals.set(session, Math.max(total, before));
    return total >= before ? total - before : total;
  }

  reset(): void {
    this.#totals.clear();
    this.#sessions.clear();
  }
}
