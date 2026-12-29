import type { AgentFailure } from './agent';

/** One thing Dalang did to find an answer. */
export interface ChatStep {
  tool: string;
  detail: string;
}

export type ChatMessage = { id: string; createdAt: string } & (
  | { from: 'you' | 'dalang'; text: string }
  | { from: 'work'; steps: ChatStep[] }
  | { from: 'app'; failure: AgentFailure; detail: string }
);

export interface Chat {
  /** The newest part of the conversation, oldest first. */
  messages: ChatMessage[];
  isThinking: boolean;
}
