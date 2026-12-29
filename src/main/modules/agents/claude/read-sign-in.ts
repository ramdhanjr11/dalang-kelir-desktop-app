import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { z } from 'zod';
import { createAgentEnvironment } from '../../../platform/agent-environment';
import { findPackage } from './find-engine';

const execute = promisify(execFile);
const statusSchema = z.object({ loggedIn: z.boolean() });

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
