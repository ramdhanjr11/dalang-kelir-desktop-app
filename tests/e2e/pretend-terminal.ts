import type { AgentProvider } from '../../src/main/modules/agents';

/** Shows what is typed, and sends it as a message after Enter. */
export const openPretendTerminal: AgentProvider['openTerminal'] = ({
  onAsked,
  onEvent,
  onOutput,
  resume = 'terminal',
}) => {
  let line = '';
  const { promise: closed, resolve: close } = Promise.withResolvers<undefined>();
  setTimeout(() => {
    onOutput('\x1b[1;32mClaude Code\x1b[0m is ready\r\n> ');
  }, 50);
  return Promise.resolve({
    closed,
    resize: () => undefined,
    write: (text) => {
      if (text !== '\r') {
        line += text;
        onOutput(text);
        return;
      }
      onAsked({ sessionId: resume, text: line });
      onEvent({ type: 'said', text: `You typed: ${line}` });
      onOutput('\r\nAnswered\r\n> ');
      line = '';
    },
    close: () => {
      close(undefined);
    },
  });
};
