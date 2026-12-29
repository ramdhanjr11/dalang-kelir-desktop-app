import { isSecretName } from '../../../../shared/secret-files';
import { invisible } from '../../../platform/invisible';
import { OUTPUT_LIMIT } from '../../../platform/follow-process';
import type { PreparedAction } from '../../vault';
import { InvalidAction } from './prepare-actions';
import {
  chooseAccount,
  DATA,
  findRepository,
  prepare,
  type Input,
  type ServiceOptions,
} from './prepare-service';

/** Makes one word of it, whatever is inside. */
const quote = (text: string) => `'${text.replaceAll("'", String.raw`'\''`)}'`;

function checkLine(text: string): void {
  if (invisible.test(text))
    throw new InvalidAction('Write one line, without invisible characters.');
}

interface ServerCommand extends Input {
  kind: 'read_server' | 'run_on_server';
  /** Makes the whole command for the folder that the project may use. */
  write: (folder: string) => string;
}

function prepareOnServer(
  options: ServiceOptions,
  { write, ...input }: ServerCommand,
): PreparedAction {
  const account = chooseAccount(options, input);
  const command = write(findRepository(options, account));
  return prepare(options, {
    ...input,
    shown: command,
    run: async (access) => {
      const { exitCode, output } = await options.services.ssh.run(access, command);
      const result = exitCode === null ? 'Stopped' : `Exit code ${String(exitCode)}`;
      return { isOk: exitCode === 0, result, text: `${DATA}\n${result}\n\n${output}` };
    },
  });
}

/** The server follows links first, so a link cannot lead out of the folder. */
export function prepareReadServer(
  options: ServiceOptions,
  { path, ...input }: Input & { path: string },
): PreparedAction {
  checkLine(path);
  if (path.split('/').some(isSecretName)) throw new InvalidAction('This path holds secrets.');
  const read = `if [ -d "$f" ]; then ls -la -- "$f"; else head -c ${String(OUTPUT_LIMIT)} -- "$f"; fi`;
  return prepareOnServer(options, {
    ...input,
    kind: 'read_server',
    write: (folder) =>
      [
        `cd -P -- ${quote(folder)} && f=$(readlink -f -- ${quote(path)}) &&`,
        `case "$f/" in "$PWD"/*) ${read};; *) echo "Outside the folder"; exit 1;; esac`,
      ].join('\n'),
  });
}

/** It starts in the folder, but can reach everything that the account on the server can. */
export function prepareRunOnServer(
  options: ServiceOptions,
  { command, ...input }: Input & { command: string },
): PreparedAction {
  checkLine(command);
  return prepareOnServer(options, {
    ...input,
    kind: 'run_on_server',
    write: (folder) => `cd -- ${quote(folder)} || exit 1\n${command}`,
  });
}
