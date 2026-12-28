import { REPORT_LINE } from '../../../shared/report';

/** Two lines on the smallest window. */
const TWO_LINES = REPORT_LINE * 2;

/** Keeps whole sentences if it can, or else whole words, and shows that something is cut. */
export function shorten(text: string, limit = TWO_LINES): string {
  const line = text.replace(/\s+/g, ' ').trim();
  if (line.length <= limit) return line;
  const sentences = /^.*[.!?](?= )/.exec(line.slice(0, limit + 1))?.[0];
  if (sentences) return sentences;
  const words = line.slice(0, limit - 1);
  return `${words.slice(0, Math.max(words.lastIndexOf(' '), limit / 2)).trimEnd()}…`;
}
