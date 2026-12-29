import type { Chat, ChatMessage, ChatStep } from '../../../../shared/chat';
import type { AppEvent } from '../../../../shared/events';

const REMEMBERED = 30;

interface Conversation {
  messages: ChatMessage[];
  sessionId?: string | undefined;
}

function describe(message: Extract<ChatMessage, { text: string }>): string {
  if (message.from === 'dalang') return `You: ${message.text}`;
  const { text, files = [] } = message;
  return `User: ${text}${files.length > 0 ? `\n(Attached then: ${files.join(', ')})` : ''}`;
}

/** What was said in the chat of every project, and which session Dalang goes on with. */
export class ChatHistory {
  readonly #projects = new Map<string, Conversation>();

  /** The newest messages, oldest first, and whether there are older ones. */
  read(projectId: string, limit: number): Pick<Chat, 'messages' | 'hasOlder'> {
    const { messages } = this.#of(projectId);
    return { messages: messages.slice(-limit), hasOlder: messages.length > limit };
  }

  findNewest(projectId: string): ChatMessage | undefined {
    return this.#of(projectId).messages.at(-1);
  }

  findSession(projectId: string): string | undefined {
    return this.#of(projectId).sessionId;
  }

  /** The end of the conversation as text, for a Dalang that does not remember it. */
  summarize(projectId: string): string {
    return this.#of(projectId)
      .messages.flatMap((message) => ('text' in message ? [describe(message)] : []))
      .slice(-REMEMBERED)
      .join('\n\n');
  }

  reset(): void {
    this.#projects.clear();
  }

  readonly apply = ({ type, projectId, id, createdAt, payload }: AppEvent): void => {
    switch (type) {
      case 'chat.you_said':
        this.#add(projectId, { id, createdAt, from: 'you', text: payload.text });
        break;
      case 'chat.you_attached':
        this.#attach(projectId, payload.names);
        break;
      case 'chat.dalang_said':
        this.#add(projectId, { id, createdAt, from: 'dalang', text: payload.text });
        break;
      case 'chat.you_stopped': {
        const { text } = payload;
        this.#add(projectId, { id, createdAt, from: 'dalang', text, isStopped: true });
        break;
      }
      case 'chat.dalang_did':
        this.#addStep(projectId, { id, createdAt }, payload);
        break;
      case 'chat.session_started':
        this.#of(projectId).sessionId = payload.sessionId;
        break;
      case 'project.taken':
      case 'chat.handed_over':
        this.#of(projectId).sessionId = undefined;
        break;
      case 'chat.failed':
        if (payload.failure === 'history_missing') this.#of(projectId).sessionId = undefined;
        else this.#add(projectId, { id, createdAt, from: 'app', ...payload });
        break;
      default:
        break;
    }
  };

  #of(projectId: string): Conversation {
    const found = this.#projects.get(projectId) ?? { messages: [] };
    this.#projects.set(projectId, found);
    return found;
  }

  /** Steps that follow each other belong together. */
  #addStep(projectId: string, first: Pick<ChatMessage, 'id' | 'createdAt'>, step: ChatStep): void {
    const conversation = this.#of(projectId);
    const last = conversation.messages.at(-1);
    if (last?.from !== 'work') {
      this.#add(projectId, { ...first, from: 'work', steps: [step] });
      return;
    }
    conversation.messages.splice(-1, 1, { ...last, steps: [...last.steps, step] });
  }

  #attach(projectId: string, files: string[]): void {
    const conversation = this.#of(projectId);
    const last = conversation.messages.at(-1);
    if (last?.from !== 'you') return;
    conversation.messages.splice(-1, 1, { ...last, files });
  }

  #add(projectId: string, message: ChatMessage): void {
    this.#of(projectId).messages.push(message);
  }
}
