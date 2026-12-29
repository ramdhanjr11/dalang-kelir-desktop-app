import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import { z } from 'zod';
import { createAgentEnvironment } from '../../../platform/agent-environment';

const execute = promisify(execFile);
const statusSchema = z.object({ loggedIn: z.boolean() });

/** During development, the Agent SDK brings Claude Code as a package. */
function findPackage(): string {
  const name = process.platform === 'win32' ? 'claude.exe' : 'claude';
  const engine = `claude-agent-sdk-${process.platform}-${process.arch}`;
  return createRequire(import.meta.url).resolve(`@anthropic-ai/${engine}/${name}`);
}

/** Without a sign-in, Claude Code answers too, but calls it a failure. */
const readFailure = (error: unknown): string =>
  z.object({ stdout: z.string() }).safeParse(error).data?.stdout ?? '';

/**
 * Asks Claude Code whether someone is signed in. Only yes or no is kept, never the account or
 * its token. Undefined if it does not say.
 */
export async function readSignIn(
  engine: string | undefined,
  environment: Record<string, string> = {},
): Promise<boolean | undefined> {
  try {
    const answer = await execute(engine ?? findPackage(), ['auth', 'status', '--json'], {
      env: { ...createAgentEnvironment(process.env), ...environment },
      windowsHide: true,
      timeout: 20_000,
    }).then(({ stdout }) => stdout, readFailure);
    return statusSchema.parse(JSON.parse(answer)).loggedIn;
  } catch {
    return undefined;
  }
}
