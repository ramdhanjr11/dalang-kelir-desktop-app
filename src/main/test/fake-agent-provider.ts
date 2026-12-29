import type { MessageFile } from '../../shared/message-file';
import type {
  AgentEvent,
  AgentProvider,
  AgentSession,
  AgentTerminal,
  SessionOptions,
  TerminalOptions,
  ToolAnswer,
} from '../modules/agents/agent-provider';
import type { TerminalSize } from '../../shared/terminal';

/** One pretend agent. A test decides what it says and does. */
export class FakeSession implements AgentSession {
  readonly received: string[] = [];
  readonly files: MessageFile[] = [];
  isStopped = false;
  isInterrupted = false;
  /** What a turn has cost when it is cut off. */
  cutOffCostUsd: number | undefined;

  constructor(readonly options: SessionOptions) {}

  readonly send = (text: string, files: readonly MessageFile[] = []): void => {
    this.received.push(text);
    this.files.push(...files);
  };

  readonly interrupt = (): void => {
    this.isInterrupted = true;
  };

  readonly stop = (): Promise<number | undefined> => {
    this.isStopped = true;
    return Promise.resolve(this.cutOffCostUsd);
  };

  readonly close = (): void => {
    this.isStopped = true;
  };

  emit(event: AgentEvent): void {
    if (!this.isStopped) this.options.onEvent(event);
  }

  useBuiltInTool(tool: string, input: Record<string, unknown>): Promise<ToolAnswer> {
    return this.options.checkTool({ tool, input });
  }

  useAppTool(name: string, input: Record<string, unknown>): Promise<string> {
    const found = this.options.appTools.find((tool) => tool.name === name);
    if (!found) throw new Error(`The agent has no tool named ${name}.`);
    return found.run(input);
  }
}

/** A pretend window with Claude Code. A test decides what is said in it. */
export class FakeTerminal implements AgentTerminal {
  readonly #end = Promise.withResolvers<undefined>();
  readonly closed = this.#end.promise;
  readonly typed: string[] = [];
  size?: TerminalSize;

  constructor(readonly options: TerminalOptions) {}

  readonly write = (text: string): void => {
    this.typed.push(text);
  };

  readonly resize = (size: TerminalSize): void => {
    this.size = size;
  };

  readonly close = (): void => {
    this.#end.resolve(undefined);
  };
}

/** Never calls a real AI, so tests need no sign-in and cost nothing. */
export class FakeAgentProvider implements AgentProvider {
  readonly sessions: FakeSession[] = [];
  readonly terminals: FakeTerminal[] = [];
  canResume = true;
  signedIn = true;
  readonly isSignedIn = () => Promise.resolve(this.signedIn);
  readonly openSignIn = () => Promise.resolve();
  readonly hasSession = () => Promise.resolve(this.canResume);
  readonly openTerminal = (options: TerminalOptions) => {
    const terminal = new FakeTerminal(options);
    this.terminals.push(terminal);
    return Promise.resolve(terminal);
  };

  readonly open = (options: SessionOptions): FakeSession => {
    const session = new FakeSession(options);
    this.sessions.push(session);
    if (options.resume && !this.canResume) {
      queueMicrotask(() => {
        session.emit({ type: 'failed', reason: 'stopped_unexpectedly', detail: 'Unknown session' });
      });
    } else {
      const sessionId = options.resume ?? `session-${String(this.sessions.length)}`;
      session.emit({ type: 'started', sessionId });
    }
    return session;
  };
}
