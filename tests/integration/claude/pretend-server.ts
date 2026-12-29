import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

export type Reply =
  | { text: string; isEndless?: true }
  | { tool: string; input: Record<string, unknown> }
  | { status: number };

function writeStream(response: ServerResponse, reply: Exclude<Reply, { status: number }>): void {
  const isText = 'text' in reply;
  const usage = { input_tokens: 10, output_tokens: 5 };
  const block = isText
    ? { type: 'text', text: '' }
    : { type: 'tool_use', id: `toolu_${String(Date.now())}`, name: reply.tool, input: {} };
  const delta = isText
    ? { type: 'text_delta', text: reply.text }
    : { type: 'input_json_delta', partial_json: JSON.stringify(reply.input) };
  const message = {
    id: `msg_${String(Date.now())}`,
    type: 'message',
    role: 'assistant',
    model: 'claude-haiku-5-5',
    content: [],
    stop_reason: null,
    stop_sequence: null,
    usage,
  };
  const events = [
    { type: 'message_start', message },
    { type: 'content_block_start', index: 0, content_block: block },
    { type: 'content_block_delta', index: 0, delta },
    { type: 'content_block_stop', index: 0 },
    {
      type: 'message_delta',
      delta: { stop_reason: isText ? 'end_turn' : 'tool_use', stop_sequence: null },
      usage,
    },
    { type: 'message_stop' },
  ];
  response.writeHead(200, { 'content-type': 'text/event-stream' });
  // An endless answer stays open after its first words.
  const isEndless = isText && reply.isEndless;
  const sent = isEndless ? events.slice(0, 3) : events;
  response.write(
    sent.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(''),
  );
  if (!isEndless) response.end();
}

export interface PretendServer {
  url: string;
  /** Everything the agent sent, as text. */
  requests: string[];
  close: () => void;
}

/** Answers like the Claude API, on this computer only, with the given replies in order. */
export async function startPretendServer(replies: Reply[]): Promise<PretendServer> {
  const requests: string[] = [];
  const server: Server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk: Buffer) => (body += chunk.toString()));
    request.on('end', () => {
      // Side requests, such as making a title, offer no tools and do not use up a reply.
      const isMain = request.url?.startsWith('/v1/messages?') && body.includes('"tools":[{');
      if (isMain) requests.push(body);
      const reply = (isMain ? replies.shift() : undefined) ?? { text: 'Done.' };
      if ('status' in reply) {
        response.writeHead(reply.status, { 'content-type': 'application/json' });
        const error = { type: 'authentication_error', message: 'Not signed in' };
        response.end(JSON.stringify({ type: 'error', error }));
      } else {
        writeStream(response, reply);
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${String(port)}`, requests, close: () => server.close() };
}
