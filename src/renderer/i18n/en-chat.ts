/** Texts of the chat with Dalang. */
export const chat = {
  name: 'Chat',
  view: 'View',
  empty:
    'Tell Dalang what you want to get done. It turns your message into cards and puts agents to work.',
  you: 'You',
  dalang: 'Dalang',
  thinking: 'Dalang is thinking…',
  message: 'Message to Dalang',
  placeholder: 'For example: checkout error on mobile, add a price filter',
  keys: 'Enter sends. Shift+Enter starts a new line.',
  missing: 'Write a message first.',
  send: 'Send',
  copy: 'Copy answer',
  copied: 'Copied',
  steps: (count: number) => (count === 1 ? '1 step' : `${String(count)} steps`),
  tools: {
    read_board: 'Read the board',
    add_task: 'Added a card',
    approve_issue: 'Approved an issue',
    start_task: 'Started an agent',
    pause_task: 'Paused an agent',
    Read: 'Read a file',
    Glob: 'Looked for files',
    Grep: 'Searched the project',
  } as Record<string, string>,
};
