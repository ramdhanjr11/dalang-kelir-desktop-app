import { defaultAddresses, type Service } from '../../../shared/account';
import { readServerAddress } from '../../../shared/server';
import { Refusal } from '../../refusal';
import { ServiceError } from './service-request';
import type { Services } from './services';
import { SERVER_CHANGED } from './ssh.adapter';

function readRefusal(service: Service, { status }: ServiceError): Refusal {
  if (status === 0) return new Refusal('no_connection');
  if (service !== 'ssh') return new Refusal('key_refused');
  return new Refusal(status === SERVER_CHANGED ? 'server_changed' : 'server_refused');
}

/** Signs in once, so a key that does not work is never saved. Gives the name of the account. */
export async function readLogin(
  services: Services,
  key: string,
  { service, address = defaultAddresses.github }: { service: Service; address?: string },
): Promise<string> {
  // It has no common way to ask whose key it is, so its address stands for it.
  if (service === 'other') return new URL(address).host;
  try {
    if (service !== 'ssh') return await services[service].readLogin({ key, address });
    const { exitCode } = await services.ssh.run({ key, address }, 'exit 0');
    if (exitCode !== 0) throw new Refusal('server_refused');
    const { user, host } = readServerAddress(address);
    return `${user}@${host}`;
  } catch (error) {
    if (!(error instanceof ServiceError)) throw error;
    throw readRefusal(service, error);
  }
}
