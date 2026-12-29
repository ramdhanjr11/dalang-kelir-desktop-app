import type { CodeHost } from './code-host';
import { createGitHub } from './github.adapter';
import { createGitLab } from './gitlab.adapter';
import { createOtherService, type OtherService } from './other-service.adapter';
import type { Fetch } from './service-request';

/** The only way out to the services of the accounts. */
export interface Services {
  github: CodeHost;
  gitlab: CodeHost;
  other: OtherService;
}

export const createServicesOnline = (fetch: Fetch): Services => ({
  github: createGitHub(fetch),
  gitlab: createGitLab(fetch),
  other: createOtherService(fetch),
});
