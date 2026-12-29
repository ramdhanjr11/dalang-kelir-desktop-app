import { z } from 'zod';

const projectRef = z.object({ projectId: z.string().min(1) });
const sizeSchema = z.object({
  columns: z.int().min(2).max(1000),
  rows: z.int().min(1).max(1000),
});
export type TerminalSize = z.infer<typeof sizeSchema>;

/** The conversation with Dalang in Claude Code, inside the window. */
export const terminalRequests = {
  openChatTerminal: projectRef,
  closeChatTerminal: projectRef,
  readChatTerminal: projectRef,
  typeInChatTerminal: projectRef.extend({ text: z.string().max(1_000_000) }),
  resizeChatTerminal: projectRef.extend(sizeSchema.shape),
};

/** What a terminal shows, with the position after it, so nothing is shown twice. */
export interface TerminalScreen {
  text: string;
  end: number;
}

export interface TerminalOutput extends TerminalScreen {
  projectId: string;
}

export interface TerminalResponses {
  openChatTerminal: null;
  closeChatTerminal: null;
  readChatTerminal: TerminalScreen;
  typeInChatTerminal: null;
  resizeChatTerminal: null;
}
