import type { ServiceAccess } from './code-host';

const LONGEST_WAIT = 30_000;

export type Fetch = (url: string, options: RequestInit) => Promise<Response>;

/** A service said no. The status is 0 when it could not be reached. */
export class ServiceError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}

export interface ServiceRequest {
  url: string;
  access: Pick<ServiceAccess, 'key' | 'signal'> & Partial<Pick<ServiceAccess, 'scheme'>>;
  method?: string;
  /** Sent as it is, if there is any. */
  body?: string | undefined;
  headers?: Record<string, string>;
}

export const writeSignIn = ({ key, scheme }: ServiceRequest['access']): string =>
  scheme === 'basic' ? `Basic ${Buffer.from(key).toString('base64')}` : `Bearer ${key}`;

export async function sendRequest(fetch: Fetch, request: ServiceRequest): Promise<Response> {
  const { url, access, method = 'GET', body, headers } = request;
  const limit = AbortSignal.timeout(LONGEST_WAIT);
  try {
    return await fetch(url, {
      method,
      headers: {
        ...headers,
        authorization: writeSignIn(access),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      // The key must never follow to another address.
      redirect: 'error',
      signal: access.signal ? AbortSignal.any([access.signal, limit]) : limit,
      ...(body ? { body } : {}),
    });
  } catch {
    // The reason may hold parts of the request, so it goes no further.
    throw new ServiceError(0, 'The service could not be reached.');
  }
}
