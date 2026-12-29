import type { TerminalResponses } from '../../shared/terminal';
import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

export function createTerminalHandlers({
  dalang,
}: Dependencies): Pick<Handlers, keyof TerminalResponses> {
  return {
    openChatTerminal: async ({ projectId }) => {
      await dalang.openTerminal(projectId);
      return null;
    },
    closeChatTerminal: async ({ projectId }) => {
      await dalang.closeTerminal(projectId);
      return null;
    },
    readChatTerminal: ({ projectId }) => dalang.terminals.read(projectId),
    typeInChatTerminal: ({ projectId, text }) => {
      dalang.terminals.type(projectId, text);
      return null;
    },
    resizeChatTerminal: ({ projectId, ...size }) => {
      dalang.terminals.resize(projectId, size);
      return null;
    },
  };
}
