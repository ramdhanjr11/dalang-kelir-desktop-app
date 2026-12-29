import type { ZodRawShape } from 'zod';
import type { AgentFailure } from '../../../shared/agent';
import type { TerminalSize } from '../../../shared/terminal';
import type { MessageFile } from '../../../shared/message-file';

export type AgentEvent =
  | { type: 'started'; sessionId: string }
  /** The agent begins to write. What it wrote before and did not say is void. */
  | { type: 'draft_started' }
  | { type: 'drafted'; text: string }
  | { type: 'said'; text: string }
  | { type: 'used_tool'; tool: string; detail: string }
  /** Comes just before the end of a turn in a chat, if it is known. */
  | { type: 'context_used'; percent: number }
  /** The agent finished answering. The cost is the total of this session so far, in dollars. */
  | { type: 'turn_ended'; costUsd: number }
  | { type: 'failed'; reason: AgentFailure; detail: string };

export interface ToolRequest {
  tool: string;
  input: Record<string, unknown>;
}

export type ToolAnswer = { allowed: true } | { allowed: false; message: string };

/** Something the app lets an agent do, next to the tools the agent brings itself. */
export interface AppTool {
  name: string;
  description: string;
  input: ZodRawShape;
  /** Gets content that was checked against `input` and returns what the agent reads. */
  run: (input: Record<string, unknown>) => Promise<string>;
}

export interface SessionOptions {
  folder: string;
  instructions: string;
  model: string;
  /** What the session may spend, in dollars. It fails with `over_budget` after that. */
  budgetUsd?: number;
  /** The session to continue, with everything that was said in it. */
  resume?: string;
  /** A person reads along. Reports also drafts and how full the context is. */
  isChat?: boolean;
  /** Names of the agent's own tools it may see at all. */
  builtInTools: readonly string[];
  appTools: readonly AppTool[];
  /** Asked before every use of a built-in tool. */
  checkTool: (request: ToolRequest) => Promise<ToolAnswer>;
  /** Failures and the end of a turn are only reported after `open` has returned. */
  onEvent: (event: AgentEvent) => void;
}

export interface AgentSession {
  send: (text: string, files?: readonly MessageFile[]) => void;
  /** Ends only the current turn. It still reports its end and cost. */
  interrupt: () => void;
  /**
   * Ends the agent process and resolves once it is gone. Nothing is reported any more, so a turn
   * that this cut off returns its cost here, if it is known: the total of the session so far.
   */
  stop: () => Promise<number | undefined>;
  /** Ends the process at once, for example because the app closes. */
  close: () => void;
}

export interface TerminalOptions extends Pick<
  SessionOptions,
  'folder' | 'instructions' | 'model' | 'resume' | 'builtInTools' | 'appTools' | 'checkTool'
> {
  /**
   * The user writes something there. The text is empty if the agent only goes on by itself. The
   * answer can hold news for the agent, or say why the message is refused.
   */
  onAsked: (asked: { sessionId: string; text: string }) => { news?: string; refusal?: string };
  /** Only what the agent said and which tools it used. */
  onEvent: (event: AgentEvent) => void;
  /** What the program shows, with the codes for colours and places of a terminal. */
  onOutput: (text: string) => void;
}

/** An agent in a terminal, where the user talks to it. */
export interface AgentTerminal {
  /** Resolves once the program has ended, no matter who ended it. */
  closed: Promise<void>;
  /** What the user types. */
  write: (text: string) => void;
  resize: (size: TerminalSize) => void;
  close: () => void;
}

/** The only door to an AI. Nothing outside an adapter knows which SDK is behind it. */
export interface AgentProvider {
  open: (options: SessionOptions) => AgentSession;
  openTerminal: (options: TerminalOptions) => Promise<AgentTerminal>;
  /** Whether a session of this folder can still be continued on this computer. */
  hasSession: (sessionId: string, folder: string) => Promise<boolean>;
  /** Whether agents have a sign-in here. Undefined if it could not be found out. */
  isSignedIn: () => Promise<boolean | undefined>;
  /** Lets the user sign in outside the app, and resolves when they are done or gave up. */
  openSignIn: () => Promise<void>;
}
