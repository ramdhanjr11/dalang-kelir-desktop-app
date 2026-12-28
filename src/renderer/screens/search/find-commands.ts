import type { Shortcut } from '../../app/shortcuts';

/** Something that can be opened or done from anywhere. */
export interface Command extends Shortcut {
  id: string;
  name: string;
  /** What it belongs to, such as a project. */
  detail?: string;
}

/** Every word must be somewhere in the name or the detail. */
export function findCommands(commands: Command[], query: string): Command[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return commands.filter(({ name, detail = '' }) => {
    const text = `${name} ${detail}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
