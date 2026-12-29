import { randomUUID } from 'node:crypto';
import {
  accountActionSchema,
  actionKindSchema,
  type Action,
  type Decision,
  type PermissionLevel,
} from '../../../shared/permission';
import type { EventBus } from '../../platform/event-bus';
import { Refusal } from '../../refusal';
import type { BoardService, TaskRef } from '../board';
import type { Accounts } from './accounts';
import type { PermissionService } from './permissions.service';

export interface ActionResult {
  isOk: boolean;
  /** One short line for the log. */
  result: string;
  /** What the agent gets to read. */
  text: string;
}

/** An action that is ready to run. What `run` does can no longer change. */
export interface PreparedAction extends Omit<Action, 'id'> {
  run: (signal: AbortSignal) => Promise<ActionResult>;
}

export interface Requester {
  ref: TaskRef;
  agent: string;
  /** Aborted when the agent stops. */
  signal: AbortSignal;
}

export interface Answer {
  actionId: string;
  isApproved: boolean;
  message?: string | undefined;
}

interface Pending {
  actionId: string;
  resolve: (answer: Answer) => void;
}

interface BrokerDependencies {
  bus: EventBus;
  board: BoardService;
  permissions: PermissionService;
  accounts: Accounts;
}

const blockedText =
  'Not allowed in this project. Go on without it, or tell the user that they can change it under Permissions, or in the Vault for an account.';

/** The only way for an agent to push, run a command or delete something. */
export class Broker {
  readonly #pending = new Map<string, Pending>();
  /** The last request of each task, because the user decides one at a time. */
  readonly #last = new Map<string, Promise<unknown>>();
  readonly #dependencies: BrokerDependencies;

  constructor(dependencies: BrokerDependencies) {
    this.#dependencies = dependencies;
  }

  /** Runs the action if it is allowed, and returns what the agent gets to read. */
  request(requester: Requester, prepared: PreparedAction): Promise<string> {
    const { taskId } = requester.ref;
    const before = this.#last.get(taskId) ?? Promise.resolve();
    const next = before.then(() => this.#handle(requester, prepared));
    const settled = next.catch(() => undefined);
    this.#last.set(taskId, settled);
    void settled.then(() => {
      if (this.#last.get(taskId) === settled) this.#last.delete(taskId);
    });
    return next;
  }

  decide(ref: TaskRef, answer: Answer): void {
    const pending = this.#pending.get(ref.taskId);
    const shown = this.#dependencies.board.get(ref).pendingAction;
    if (shown?.id !== answer.actionId || pending?.actionId !== answer.actionId)
      throw new Refusal('not_found');
    // It keeps waiting, so the user can unlock the Vault and then approve it.
    if (answer.isApproved && shown.accountId) this.#dependencies.accounts.checkOpen();
    this.#pending.delete(ref.taskId);
    this.#record(ref, answer.actionId, {
      decision: answer.isApproved ? 'approved' : 'denied',
      by: 'you',
      ...(answer.message && { message: answer.message }),
    });
    this.#dependencies.board.move(ref, 'running');
    pending.resolve(answer);
  }

  /** Withdraws the action that waits for the user, because its agent is gone. */
  cancel(ref: TaskRef): void {
    const { board } = this.#dependencies;
    const actionId = board.get(ref).pendingAction?.id;
    if (!actionId) return;
    this.#record(ref, actionId, { decision: 'cancelled', by: 'app' });
    board.move(ref, 'running');
    this.#pending.get(ref.taskId)?.resolve({ actionId, isApproved: false });
    this.#pending.delete(ref.taskId);
  }

  async #handle(requester: Requester, { run, ...content }: PreparedAction): Promise<string> {
    const { ref, agent, signal } = requester;
    signal.throwIfAborted();
    const { bus } = this.#dependencies;
    const { projectId, taskId } = ref;
    const action: Action = { id: randomUUID(), ...content };
    bus.record({
      type: 'action.requested',
      version: 1,
      projectId,
      payload: { taskId, agent, action },
    });

    const level = this.#findLevel(projectId, action);
    if (level === 'deny') {
      this.#record(ref, action.id, { decision: 'blocked', by: 'rule' });
      return blockedText;
    }
    if (level === 'auto') {
      this.#record(ref, action.id, { decision: 'automatic', by: 'rule' });
    } else {
      const { isApproved, message } = await this.#ask(ref, action.id);
      if (!isApproved) return `The user said no. ${message ?? 'Go on without it.'}`;
    }

    signal.throwIfAborted();
    const { text, ...outcome } = await run(signal);
    const payload = { taskId, actionId: action.id, ...outcome };
    bus.record({ type: 'action.finished', version: 1, projectId, payload });
    return text;
  }

  #findLevel(projectId: string, { kind, accountId }: Action): PermissionLevel {
    const { permissions, accounts } = this.#dependencies;
    const own = actionKindSchema.safeParse(kind);
    if (own.success) return permissions.read(projectId)[own.data];
    if (!accountId) return 'deny';
    return accounts.findLevel({ projectId, accountId }, accountActionSchema.parse(kind));
  }

  #ask(ref: TaskRef, actionId: string): Promise<Answer> {
    return new Promise((resolve) => {
      this.#pending.set(ref.taskId, { actionId, resolve });
      this.#dependencies.board.move(ref, 'needs_you');
    });
  }

  #record(
    { projectId, taskId }: TaskRef,
    actionId: string,
    decision: { decision: Decision; by: 'you' | 'rule' | 'app'; message?: string },
  ): void {
    const payload = { taskId, actionId, ...decision };
    this.#dependencies.bus.record({ type: 'action.decided', version: 1, projectId, payload });
  }
}
