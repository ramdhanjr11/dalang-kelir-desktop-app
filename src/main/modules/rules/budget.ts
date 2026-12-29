import { Refusal } from '../../refusal';
import type { RulesService } from './rules.service';
import type { Spending } from './spending';

/** Less than this is not worth starting for. */
const LEAST_USD = 0.01;

interface Wish {
  /** What it may spend at most. Null means as much as is fair. */
  limitUsd: number | null;
  /** How many could still ask for a part of what is left, this one included. */
  parts: number;
}

interface Held {
  projectId: string;
  amountUsd: number;
}

/**
 * Shares the daily limit of a project between everyone who works at the same time. Each of them
 * gets its part before it starts, so together they stay within the limit.
 */
export class Budget {
  readonly #held = new Map<string, Held>();
  readonly #rules: RulesService;
  readonly #spending: Spending;

  constructor(rules: RulesService, spending: Spending) {
    this.#rules = rules;
    this.#spending = spending;
  }

  isUsedUp(projectId: string): boolean {
    return this.#findLeft(projectId) < LEAST_USD;
  }

  /** Keeps a part for the holder until `release`. Undefined means no limit. */
  hold(projectId: string, holder: string, { limitUsd, parts }: Wish): number | undefined {
    this.release(holder);
    const left = this.#findLeft(projectId);
    if (left < LEAST_USD) throw new Refusal('daily_limit');
    const fair = left / parts;
    // Even one with a high limit of its own leaves a part for the others.
    const most = left === Infinity ? left : Math.max(fair, left - fair);
    const amountUsd = limitUsd === null ? fair : Math.min(limitUsd, most);
    if (amountUsd === Infinity) return undefined;
    this.#held.set(holder, { projectId, amountUsd });
    return amountUsd;
  }

  release(holder: string): void {
    this.#held.delete(holder);
  }

  /** What is neither spent nor promised to someone. */
  #findLeft(projectId: string): number {
    const { dailyLimitUsd } = this.#rules.read(projectId);
    if (dailyLimitUsd === null) return Infinity;
    const held = [...this.#held.values()].filter((one) => one.projectId === projectId);
    const promised = held.reduce((sum, { amountUsd }) => sum + amountUsd, 0);
    return dailyLimitUsd - this.#spending.read(projectId) - promised;
  }
}
