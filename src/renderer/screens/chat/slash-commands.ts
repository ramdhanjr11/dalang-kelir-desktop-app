export const slashNames = [
  'model',
  'account',
  'new',
  'terminal',
  'task',
  'issue',
  'board',
  'report',
  'rules',
  'stop',
] as const;
export type SlashName = (typeof slashNames)[number];

export interface SlashCommand {
  name: SlashName;
  /** Only for a new card: its title. */
  title: string;
}

/** The commands that fit while the user is still typing the first word. */
export function findSlash(text: string): SlashName[] {
  const typed = /^\/([a-z]*)$/i.exec(text)?.[1]?.toLowerCase();
  return typed === undefined ? [] : slashNames.filter((name) => name.startsWith(typed));
}

/** Anything that is not exactly a command is a normal message. */
export function readSlash(text: string): SlashCommand | undefined {
  const [, word = '', title = ''] = /^\/([a-z]+)(?:\s+(\S[^\n]*))?$/i.exec(text.trim()) ?? [];
  const name = slashNames.find((known) => known === word.toLowerCase());
  const takesTitle = name === 'task' || name === 'issue';
  return name && (takesTitle || !title) ? { name, title } : undefined;
}
