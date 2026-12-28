import type { AgentFailure } from './agent';

export type ChatMessage = { id: string; createdAt: string } & (
  { from: 'you' | 'dalang'; text: string } | { from: 'app'; failure: AgentFailure; detail: string }
);

export interface Chat {
  /** The newest part of the conversation, oldest first. */
  messages: ChatMessage[];
  isThinking: boolean;
}
