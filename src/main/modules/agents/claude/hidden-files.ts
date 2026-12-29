import { secretNames } from '../../../../shared/secret-files';

const anyCase = (name: string) =>
  name.replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`);

/** A search opens files that `checkTool` never hears about, so Claude Code must skip these. */
export const hiddenFiles = secretNames.map((name) => `Read(**/${anyCase(name)})`);
