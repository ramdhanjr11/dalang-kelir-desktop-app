import { randomBytes, timingSafeEqual } from 'node:crypto';
import { once } from 'node:events';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { TerminalOptions } from '../agent-provider';
import { answerHook } from './answer-hook';
import { openToolLine } from './tool-line';

const LARGEST_MESSAGE = 5_000_000;
export const TOOLS_PATH = '/tools';
export const HOOKS_PATH = '/hooks';

export interface TerminalDoor {
  url: string;
  /** Whoever has it may use the tools, so it is never written to a file. */
  key: string;
  close: () => void;
}

async function readContent(request: IncomingMessage): Promise<unknown> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of request as AsyncIterable<Buffer>) {
    size += part.length;
    if (size > LARGEST_MESSAGE) throw new Error('The message is too large.');
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

/** A page in a browser can reach this computer too, but it cannot hide where it comes from. */
function isFromTerminal({ headers }: IncomingMessage, host: string, key: string): boolean {
  if (headers.origin !== undefined || headers.host !== host) return false;
  const given = Buffer.from(headers.authorization ?? '');
  const expected = Buffer.from(`Bearer ${key}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Lets one Claude Code in a terminal use the tools of the app, as long as it is open. Only
 * programs on this computer can reach it, and only with the key of this one terminal.
 */
export async function openTerminalDoor(options: TerminalOptions): Promise<TerminalDoor> {
  const key = randomBytes(32).toString('base64url');
  const line = await openToolLine(options.appTools);
  let host = '';

  const answer = async (request: IncomingMessage, response: ServerResponse) => {
    if (!isFromTerminal(request, host, key)) return void response.writeHead(403).end();
    if (request.method !== 'POST') return void response.writeHead(405).end();
    const content = await readContent(request);
    if (request.url === HOOKS_PATH) {
      const result = JSON.stringify(await answerHook(content, options));
      response.writeHead(200, { 'content-type': 'application/json' }).end(result);
    } else if (request.url === TOOLS_PATH && typeof content === 'object' && content) {
      line.answer(content, response);
    } else response.writeHead(404).end();
  };
  const server = createServer((request, response) => {
    answer(request, response).catch(() => {
      if (!response.headersSent) response.writeHead(400);
      response.end();
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  host = `127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  return {
    url: `http://${host}`,
    key,
    close: () => {
      server.close();
      server.closeAllConnections();
      void line.close();
    },
  };
}
