import { createSdkMcpServer, tool } from '@anthropic-ai/claude-agent-sdk';
import type { AppTool } from '../agent-provider';
import { APP_SERVER } from './app-tool-names';

/** A tool may wait for the user, so Claude Code must not give up on it. One week. */
export const patience = { MCP_TOOL_TIMEOUT: String(7 * 24 * 60 * 60_000) };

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

/** Offers tools of the app in the form that Claude Code understands. */
export const createAppServer = (tools: readonly AppTool[]) =>
  createSdkMcpServer({ name: APP_SERVER, tools: tools.map(toSdkTool) });
