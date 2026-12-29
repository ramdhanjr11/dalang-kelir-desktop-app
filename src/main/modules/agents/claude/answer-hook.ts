import { z } from 'zod';
import type { TerminalOptions } from '../agent-provider';
import { APP_TOOL_PREFIX } from './app-tool-names';
import { describeInput } from './translate-message';

const toolUse = { tool_name: z.string(), tool_input: z.record(z.string(), z.unknown()) };

const hookSchema = z.discriminatedUnion('hook_event_name', [
  z.object({
    hook_event_name: z.literal('UserPromptSubmit'),
    session_id: z.string().min(1),
    prompt: z.string(),
    source: z.string().optional(),
  }),
  z.object({ hook_event_name: z.literal('PreToolUse'), ...toolUse }),
  z.object({ hook_event_name: z.literal('PostToolUse'), ...toolUse }),
  z.object({
    hook_event_name: z.literal('Stop'),
    last_assistant_message: z.string().optional(),
  }),
]);
type Hook = z.infer<typeof hookSchema>;

export const hookNames = hookSchema.options.map(
  ({ shape }) => shape.hook_event_name.value,
) satisfies Hook['hook_event_name'][];

/** Claude Code sends some messages itself, for example to go on after a pause. */
const people = [undefined, 'user', 'sdk'];

type Prompt = Extract<Hook, { hook_event_name: 'UserPromptSubmit' }>;

function answerPrompt({ session_id: sessionId, prompt, source }: Prompt, options: TerminalOptions) {
  const text = people.includes(source) ? prompt.trim() : '';
  const { refusal, news } = options.onAsked({ sessionId, text });
  if (refusal !== undefined) return { decision: 'block', reason: refusal };
  if (!news) return {};
  return { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: news } };
}

async function decideTool(tool: string, input: Record<string, unknown>, options: TerminalOptions) {
  // The tools of the app check everything themselves.
  if (tool.startsWith(APP_TOOL_PREFIX)) return {};
  const answer = await options.checkTool({ tool, input });
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      ...(answer.allowed
        ? { permissionDecision: 'allow' }
        : { permissionDecision: 'deny', permissionDecisionReason: answer.message }),
    },
  };
}

/** Claude Code tells what happens in the terminal, and asks before it uses a tool. */
export async function answerHook(content: unknown, options: TerminalOptions): Promise<object> {
  const hook = hookSchema.parse(content);
  switch (hook.hook_event_name) {
    case 'UserPromptSubmit':
      return answerPrompt(hook, options);
    case 'PreToolUse':
      return decideTool(hook.tool_name, hook.tool_input, options);
    case 'PostToolUse':
      options.onEvent({
        type: 'used_tool',
        tool: hook.tool_name.replace(APP_TOOL_PREFIX, ''),
        detail: describeInput(hook.tool_input),
      });
      return {};
    case 'Stop': {
      const text = hook.last_assistant_message?.trim();
      if (text) options.onEvent({ type: 'said', text });
      return {};
    }
  }
}
