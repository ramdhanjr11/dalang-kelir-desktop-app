import { setTimeout } from 'node:timers/promises';
import {
  createSdkMcpServer,
  query,
  tool,
  type HookCallback,
  type Options,
  type Query,
  type SDKUserMessage,
} from '@anthropic-ai/claude-agent-sdk';
import { secretNames } from '../../../../shared/secret-files';
import { createAgentEnvironment } from '../../../platform/agent-environment';
import type {
  AgentEvent,
  AgentProvider,
  AgentSession,
  AppTool,
  SessionOptions,
} from '../agent-provider';
import { APP_SERVER, APP_TOOL_PREFIX } from './app-tool-names';
import { createContent } from './create-content';
import { MessageQueue } from './message-queue';
import { readSignIn } from './read-sign-in';
import { openSignIn } from './sign-in';
import { translateMessage } from './translate-message';

const CONTEXT_LIMIT_MS = 2_000;
/** How long a cut off turn may take to say what it cost. */
const COST_LIMIT_MS = 2_000;

type Environment = Record<string, string>;

interface ClaudeSettings {
  /** Extra variables for Claude Code. Tests use them to point it at a pretend server. */
  environment?: Environment;
  /** Where Claude Code is. Without it, the Agent SDK finds its own. */
  engine?: string | undefined;
}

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

/** A search opens files that `checkTool` never hears about, so Claude Code must skip these. */
const anyCase = (name: string) =>
  name.replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`);
const hiddenFiles = secretNames.map((name) => `Read(**/${anyCase(name)})`);

function createSdkOptions(options: SessionOptions, settings: ClaudeSettings): Options {
  const { environment, engine } = settings;
  const { folder, instructions, model, resume, budgetUsd } = options;
  const { builtInTools, appTools, checkTool, isChat = false } = options;
  return {
    ...guardTools(checkTool),
    cwd: folder,
    model,
    includePartialMessages: isChat,
    ...(engine && { pathToClaudeCodeExecutable: engine }),
    ...(resume && { resume }),
    ...(budgetUsd !== undefined && { maxBudgetUsd: budgetUsd }),
    env: { ...createAgentEnvironment(process.env), ...patience, ...environment },
    systemPrompt: { type: 'preset', preset: 'claude_code', append: instructions },
    tools: [...builtInTools],
    disallowedTools: hiddenFiles,
    allowedTools: appTools.map(({ name }) => `${APP_TOOL_PREFIX}${name}`),
    mcpServers: {
      [APP_SERVER]: createSdkMcpServer({ name: APP_SERVER, tools: appTools.map(toSdkTool) }),
    },
    strictMcpConfig: true,
    // Settings of the computer or the project could allow actions behind the app's back.
    settingSources: [],
  };
}

/** Not worth waiting long for, and nothing depends on it. */
async function readContext(stream: Query): Promise<AgentEvent[]> {
  const usage = await Promise.race([
    stream.getContextUsage({ detail: 'summary' }).catch(() => undefined),
    setTimeout(CONTEXT_LIMIT_MS, undefined, { ref: false }),
  ]);
  return usage ? [{ type: 'context_used', percent: Math.round(usage.percentage) }] : [];
}

interface Reporting {
  isStopped: () => boolean;
  /** Also called after a stop, for the turn that it cut off. */
  onTurnEnded: (costUsd: number) => void;
}

async function reportAll(stream: Query, options: SessionOptions, reporting: Reporting) {
  const { onEvent, isChat = false } = options;
  const { isStopped, onTurnEnded } = reporting;
  try {
    for await (const message of stream) {
      const isEnd = message.type === 'result';
      if (isEnd) onTurnEnded(message.total_cost_usd);
      const context = isChat && isEnd && !isStopped() ? await readContext(stream) : [];
      if (isStopped()) continue;
      context.forEach(onEvent);
      translateMessage(message).forEach(onEvent);
    }
  } catch (error) {
    if (isStopped()) return;
    onEvent({ type: 'failed', reason: 'stopped_unexpectedly', detail: String(error) });
  }
}

/** Nothing may start any more once the session is stopping. */
function blockWhenStopped(options: SessionOptions, isStopped: () => boolean): SessionOptions {
  return {
    ...options,
    checkTool: (request) =>
      isStopped()
        ? Promise.resolve({ allowed: false, message: 'Stopped.' })
        : options.checkTool(request),
    appTools: options.appTools.map((appTool) => ({
      ...appTool,
      run: (input) => (isStopped() ? Promise.reject(new Error('Stopped.')) : appTool.run(input)),
    })),
  };
}

function openSession(options: SessionOptions, settings: ClaudeSettings): AgentSession {
  const messages = new MessageQueue<SDKUserMessage>();
  let isStopped = false;
  /** The turn that is going on. It resolves with the cost once it ends. */
  let turn: PromiseWithResolvers<number> | undefined;
  const guarded = blockWhenStopped(options, () => isStopped);
  const stream = query({ prompt: messages, options: createSdkOptions(guarded, settings) });
  const finished = reportAll(stream, options, {
    isStopped: () => isStopped,
    onTurnEnded: (costUsd) => {
      turn?.resolve(costUsd);
      turn = undefined;
    },
  });
  const close = () => {
    isStopped = true;
    messages.close();
    stream.close();
  };
  return {
    send: (text, files = []) => {
      turn ??= Promise.withResolvers();
      const content = createContent(text, files);
      messages.push({ type: 'user', message: { role: 'user', content }, parent_tool_use_id: null });
    },
    interrupt: () => {
      stream.interrupt().catch((error: unknown) => {
        if (isStopped) return;
        options.onEvent({ type: 'failed', reason: 'stopped_unexpectedly', detail: String(error) });
      });
    },
    stop: async () => {
      isStopped = true;
      const costUsd = turn && (await cutOff(stream, turn.promise));
      close();
      await finished;
      return costUsd;
    },
    close,
  };
}

/** Claude Code says what a turn has cost only when the turn ends, so this ends it. */
async function cutOff(stream: Query, cost: Promise<number>): Promise<number | undefined> {
  const isOver = stream.interrupt().then(
    () => cost,
    () => undefined,
  );
  return Promise.race([isOver, setTimeout(COST_LIMIT_MS, undefined, { ref: false })]);
}

/**
 * Runs Claude through the official Agent SDK. Each session is a Claude Code process of its own,
 * and signing in happens there. The app never sees the sign-in.
 */
export function createClaudeProvider(settings: ClaudeSettings = {}): AgentProvider {
  return {
    open: (options) => openSession(options, settings),
    isSignedIn: () => readSignIn(settings.engine, settings.environment),
    openSignIn: () => openSignIn(settings.engine, settings.environment),
  };
}
