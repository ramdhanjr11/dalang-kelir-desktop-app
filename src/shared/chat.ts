import type { AgentFailure } from './agent';

/** One thing Dalang did to find an answer. */
export interface ChatStep {
  tool: string;
  detail: string;
}

export type ChatMessage = { id: string; createdAt: string } &
  /** Of attached files only the names are kept. */
  (
    | { from: 'you'; text: string; files?: string[] }
    | { from: 'dalang'; text: string; isStopped?: true }
    | { from: 'work'; steps: ChatStep[] }
    | { from: 'app'; failure: AgentFailure; detail: string }
  );

export interface Chat {
  /** The newest part of the conversation, oldest first. */
  messages: ChatMessage[];
  hasOlder?: boolean;
  isThinking: boolean;
  /** The conversation goes on in a terminal of Claude Code. */
  isInTerminal?: boolean;
  /** How much of what the model can remember is in use. Unknown before the first answer. */
  contextPercent?: number | undefined;
}

/** An answer that is still being written. It is never stored. */
export interface Draft {
  projectId: string;
  /** The newest message when it was written. A newer one replaces the draft. */
  after: string | undefined;
  text: string;
}
