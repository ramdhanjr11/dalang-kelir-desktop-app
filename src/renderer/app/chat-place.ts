const STORAGE_KEY = 'chat-place';

/** Where the conversation with a Dalang goes on when its project is chosen. */
export type ChatPlace = 'app' | 'terminal';

/** Each computer has its own choice. */
export const readChatPlace = (): ChatPlace =>
  localStorage.getItem(STORAGE_KEY) === 'terminal' ? 'terminal' : 'app';

export function saveChatPlace(place: ChatPlace): void {
  localStorage.setItem(STORAGE_KEY, place);
}
