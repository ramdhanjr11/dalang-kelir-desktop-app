import type { ChangedLine } from '../../../../shared/work';

const position = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

/** Turns the diff of one file, as Git prints it, into numbered lines. */
export function parseDiff(diff: string): ChangedLine[] {
  const lines: ChangedLine[] = [];
  let before = 0;
  let after = 0;
  for (const line of diff.split(/\r?\n/)) {
    const start = position.exec(line);
    if (start) {
      before = Number(start[1]);
      after = Number(start[2]);
      if (lines.length > 0 || after > 1) lines.push({ kind: 'gap', text: '' });
      continue;
    }
    // Everything before the first position is about the file, not its content.
    if (before === 0 && after === 0) continue;
    const text = line.slice(1);
    if (line.startsWith('+')) lines.push({ kind: 'added', number: after++, text });
    else if (line.startsWith('-')) lines.push({ kind: 'removed', number: before++, text });
    else if (!line.startsWith('\\')) {
      before += 1;
      lines.push({ kind: 'same', number: after++, text });
    }
  }
  return lines;
}
