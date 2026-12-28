import {
  createSdkMcpServer,
  query,
  tool,
  type HookCallback,
  type Options,
  type Query,
  type SDKUserMessage,
} from '@anthropic-ai/claude-agent-sdk';
import { createAgentEnvironment } from '../../../platform/agent-environment';
import type { AgentProvider, AgentSession, AppTool, SessionOptions } from '../agent-provider';
import { APP_SERVER, APP_TOOL_PREFIX } from './app-tool-names';
import { MessageQueue } from './message-queue';
import { translateMessage } from './translate-message';

type Environment = Record<string, string>;

/** A tool may wait for the user, so Claude Code must not give up on it. One week. */
const patience = { MCP_TOOL_TIMEOUT: String(7 * 24 * 60 * 60_000) };

function toSdkTool({ name, description, input, run }: AppTool) {
  return tool(name, description, input, async (content: Record<string, unknown>) => {
    try {
      return { content: [{ type: 'text', text: await run(content) }] };
    } catch (error) {
      // The agent reads this, so it can choose another way.
      return { content: [{ type: 'text', text: String(error) }], isError: true };
    }
  });
}

/**
 * Sends every built-in tool call to `checkTool`. Without the hook, Claude Code would run calls
 * it trusts itself. The hook only asks, because a hook has a time limit and a person has not.
 */
function guardTools(checkTool: SessionOptions['checkTool']): Options {
  const ask: HookCallback = (input) => {
    const isAppTool =
      input.hook_event_name === 'PreToolUse' && input.tool_name.startsWith(APP_TOOL_PREFIX);
    if (isAppTool) return Promise.resolve({});
    return Promise.resolve({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask' },
    });
  };
  return {
    permissionMode: 'default',
    hooks: { PreToolUse: [{ hooks: [ask] }] },
    canUseTool: async (name, input) => {
      const answer = await checkTool({ tool: name, input });
      return answer.allowed
        ? { behavior: 'allow', updatedInput: input }
        : { behavior: 'deny', message: answer.message };
    },
  };
}

function createSdkOptions(options: SessionOptions, environment: Environment): Options {
  const { folder, instructions, model, resume, budgetUsd } = options;
  const { builtInTools, appTools, checkTool, hasDrafts = false } = options;
  return {
    ...guardTools(checkTool),
    cwd: folder,
    model,
    includePartialMessages: hasDrafts,
    ...(resume && { resume }),
    ...(budgetUsd !== undefined && { maxBudgetUsd: budgetUsd }),
    env: { ...createAgentEnvironment(process.env), ...patience, ...environment },
    systemPrompt: { type: 'preset', preset: 'claude_code', append: instructions },
    tools: [...builtInTools],
    allowedTools: appTools.map(({ name }) => `${APP_TOOL_PREFIX}${name}`),
    mcpServers: {
      [APP_SERVER]: createSdkMcpServer({ name: APP_SERVER, tools: appTools.map(toSdkTool) }),
    },
    strictMcpConfig: true,
    // Settings of the computer or the project could allow actions behind the app's back.
    settingSources: [],
  };
}

async function reportAll(stream: Query, { onEvent }: SessionOptions, isStopped: () => boolean) {
  try {
    for await (const message of stream) {
      if (isStopped()) return;
      translateMessage(message).forEach(onEvent);
    }
  } catch (error) {
    if (isStopped()) return;
    onEvent({ type: 'failed', reason: 'stopped_unexpectedly', detail: String(error) });
  }
}

function openSession(options: SessionOptions, environment: Environment): AgentSession {
  const messages = new MessageQueue<SDKUserMessage>();
  const stream = query({ prompt: messages, options: createSdkOptions(options, environment) });
  let isStopped = false;
  const finished = reportAll(stream, options, () => isStopped);
  return {
    send: (text) => {
      messages.push({
        type: 'user',
        message: { role: 'user', content: text },
        parent_tool_use_id: null,
      });
    },
    interrupt: () => {
      stream.interrupt().catch((error: unknown) => {
        if (isStopped) return;
        options.onEvent({ type: 'failed', reason: 'stopped_unexpectedly', detail: String(error) });
      });
    },
    stop: async () => {
      isStopped = true;
      messages.close();
      stream.close();
      await finished;
    },
  };
}

/**
 * Runs Claude through the official Agent SDK. Each session is a Claude Code process of its own,
 * and signing in happens there. The app never sees the sign-in. Tests use `environment` to
 * point it at a pretend server.
 */
export function createClaudeProvider(environment: Environment = {}): AgentProvider {
  return { open: (options) => openSession(options, environment) };
}
