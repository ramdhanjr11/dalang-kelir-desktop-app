import { requestSchemas, type RequestInput, type Response, type Result } from '../../shared/api';
import type { RequestName } from '../../shared/request-names';
import { Refusal } from '../refusal';

export type Handlers = {
  [Name in RequestName]: (input: RequestInput<Name>) => Response<Name> | Promise<Response<Name>>;
};

/** Checks the content of a request, runs it, and turns every failure into an answer. */
export async function answerRequest<Name extends RequestName>(
  handlers: Handlers,
  name: Name,
  input: unknown,
): Promise<Result<Response<Name>>> {
  try {
    const checked = requestSchemas[name].parse(input) as RequestInput<Name>;
    return { ok: true, value: await handlers[name](checked) };
  } catch (error) {
    if (error instanceof Refusal) return { ok: false, reason: error.reason };
    console.error(`The request ${name} failed.`, error);
    return { ok: false, reason: 'failed' };
  }
}
