import type { ServerResponse } from 'node:http';
import type { AppTool } from '../agent-provider';
import { createAppServer } from './app-server';

type Transport = Parameters<ReturnType<typeof createAppServer>['instance']['connect']>[0];
type Message = Parameters<Transport['send']>[0];

/** Often enough that nobody takes a slow tool for a lost connection. */
const SIGN_OF_LIFE_MS = 15_000;

export interface ToolLine {
  /** Passes on one message of Claude Code and writes the answer, if there is one. */
  answer: (message: object, response: ServerResponse) => void;
  close: () => Promise<void>;
}

/** Connects the tools of the app with requests that come in one by one. */
export async function openToolLine(tools: readonly AppTool[]): Promise<ToolLine> {
  const { instance } = createAppServer(tools);
  const waiting = new Map<unknown, (message: Message) => void>();
  const transport: Transport = {
    start: () => Promise.resolve(),
    close: () => Promise.resolve(),
    send: (message) => {
      // Messages that answer nothing, such as progress, have nowhere to go.
      if ('id' in message && !('method' in message)) waiting.get(message.id)?.(message);
      return Promise.resolve();
    },
  };
  await instance.connect(transport);

  return {
    answer: (message, response) => {
      if (!('id' in message && 'method' in message)) {
        transport.onmessage?.(message as Message);
        response.writeHead(202).end();
        return;
      }
      const { id } = message;
      response.writeHead(200, { 'content-type': 'text/event-stream' });
      response.flushHeaders();
      const timer = setInterval(() => response.write(': still working\n\n'), SIGN_OF_LIFE_MS);
      response.once('close', () => {
        clearInterval(timer);
        waiting.delete(id);
      });
      waiting.set(id, (answer) => {
        response.end(`event: message\ndata: ${JSON.stringify(answer)}\n\n`);
      });
      transport.onmessage?.(message as Message);
    },
    close: () => instance.close(),
  };
}
