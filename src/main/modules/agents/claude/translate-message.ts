import type {
  SDKAssistantMessage,
  SDKAssistantMessageError,
  SDKMessage,
  SDKPartialAssistantMessage,
  SDKResultMessage,
} from '@anthropic-ai/claude-agent-sdk';
import type { AgentFailure } from '../../../../shared/agent';
import type { AgentEvent } from '../agent-provider';
import { APP_TOOL_PREFIX } from './app-tool-names';

const failures: Partial<Record<SDKAssistantMessageError, AgentFailure>> = {
  authentication_failed: 'signed_out',
  oauth_org_not_allowed: 'signed_out',
  account_on_hold: 'signed_out',
  verification_required: 'signed_out',
  billing_error: 'usage_limit',
  rate_limit: 'usage_limit',
  overloaded: 'overloaded',
  server_error: 'overloaded',
  model_not_found: 'model_missing',
};

/** The one part of a tool call that tells a person what it is about. */
export function describeInput(input: unknown): string {
  if (typeof input !== 'object' || input === null) return '';
  const fields = new Map<string, unknown>(Object.entries(input));
  const names = ['command', 'file_path', 'path', 'pattern', 'url', 'title'];
  const found = names.map((name) => fields.get(name)).find((value) => typeof value === 'string');
  return typeof found === 'string' ? found : '';
}

function translateAssistant({ message, error }: SDKAssistantMessage): AgentEvent[] {
  const text = message.content.flatMap((block) => (block.type === 'text' ? [block.text] : []));
  if (error) {
    const reason = failures[error] ?? 'stopped_unexpectedly';
    // Its text names a command that only exists in a terminal. The app has a button for it.
    if (error === 'authentication_failed') return [{ type: 'failed', reason, detail: '' }];
    return [{ type: 'failed', reason, detail: text.join('\n') || error }];
  }
  return message.content.flatMap((block): AgentEvent[] => {
    if (block.type === 'text' && block.text.trim()) return [{ type: 'said', text: block.text }];
    if (block.type !== 'tool_use') return [];
    const tool = block.name.replace(APP_TOOL_PREFIX, '');
    return [{ type: 'used_tool', tool, detail: describeInput(block.input) }];
  });
}

function translatePartial({ event }: SDKPartialAssistantMessage): AgentEvent[] {
  if (event.type === 'message_start') return [{ type: 'draft_started' }];
  if (event.type !== 'content_block_delta' || event.delta.type !== 'text_delta') return [];
  return [{ type: 'drafted', text: event.delta.text }];
}

function translateResult(message: SDKResultMessage): AgentEvent[] {
  const ended: AgentEvent = { type: 'turn_ended', costUsd: message.total_cost_usd };
  if (message.subtype === 'success') return [ended];
  const reason =
    message.subtype === 'error_max_budget_usd' ? 'over_budget' : 'stopped_unexpectedly';
  // The failure comes first, so the end of the turn is not taken for an answer.
  return [{ type: 'failed', reason, detail: message.errors.join('\n') }, ended];
}

/** Turns what the SDK says into events of the app. Most messages mean nothing to the app. */
export function translateMessage(message: SDKMessage): AgentEvent[] {
  if (message.type === 'system' && message.subtype === 'init') {
    return [{ type: 'started', sessionId: message.session_id }];
  }
  if (message.type === 'assistant') return translateAssistant(message);
  if (message.type === 'stream_event') return translatePartial(message);
  if (message.type === 'result') return translateResult(message);
  return [];
}
