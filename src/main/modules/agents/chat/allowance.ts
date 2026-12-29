import { Refusal } from '../../../refusal';
import type { Budget, Spending } from '../../rules';
import type { Supervisor } from '../runs/supervisor';

interface AllowanceOptions {
  projectId: string;
  budget: Budget;
  spending: Spending;
  supervisor: Pick<Supervisor, 'countFree'>;
}

interface Allowed {
  /** Undefined means no limit. */
  budgetUsd: number | undefined;
}

/** What one answer of Dalang may cost, so its part of the day is never more than fair. */
export class Allowance {
  readonly #options: AllowanceOptions;
  /** What the open session may still spend. Claude Code gets this once, when it opens. */
  #left: number | undefined;

  constructor(options: AllowanceOptions) {
    this.#options = options;
  }

  /** Keeps a part of the day for the next answer. Returns nothing if the day is used up. */
  take(): Allowed | undefined {
    const { budget, supervisor, projectId } = this.#options;
    const parts = supervisor.countFree(projectId) + 1;
    try {
      return { budgetUsd: budget.hold(projectId, projectId, { limitUsd: null, parts }) };
    } catch (error) {
      if (error instanceof Refusal) return undefined;
      throw error;
    }
  }

  open(amountUsd: number | undefined): void {
    this.#left = amountUsd;
  }

  /** Whether the open session can go on: not with too much, and not with too little. */
  fits(amountUsd: number | undefined): boolean {
    const left = this.#left;
    if (left === undefined || amountUsd === undefined) return left === amountUsd;
    return left <= amountUsd && left >= amountUsd / 2;
  }

  /** Gives back what an answer did not use, after `record` has saved what it cost. */
  settle(record: () => void): void {
    const { budget, spending, projectId } = this.#options;
    const before = spending.read(projectId);
    record();
    if (this.#left !== undefined) this.#left -= spending.read(projectId) - before;
    budget.release(projectId);
  }
}
