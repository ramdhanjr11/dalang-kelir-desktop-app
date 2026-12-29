export interface HostIssue {
  number: number;
  title: string;
  body: string;
}

export interface PullRequest {
  title: string;
  body: string;
  /** The branch with the work. */
  head: string;
  /** The branch that it should go into. */
  base: string;
}

/** For one request: whose key, and where it may be used. */
export interface ServiceAccess {
  key: string;
  /** The service itself, such as `https://gitlab.com`. */
  address: string;
  /** Such as `owner/name`. Another service has its address here. */
  repository: string;
  scheme: 'bearer' | 'basic';
  signal?: AbortSignal;
}

/** A service with repositories. GitLab calls a pull request a merge request. */
export interface CodeHost {
  readLogin: (access: Pick<ServiceAccess, 'key' | 'address'>) => Promise<string>;
  /** The newest open ones. */
  listIssues: (access: ServiceAccess) => Promise<HostIssue[]>;
  readIssue: (access: ServiceAccess, number: number) => Promise<HostIssue>;
  /** Gives the address of what was made. */
  createIssue: (access: ServiceAccess, issue: { title: string; body: string }) => Promise<string>;
  /** Gives the address of the comment. */
  commentIssue: (access: ServiceAccess, number: number, body: string) => Promise<string>;
  closeIssue: (access: ServiceAccess, number: number) => Promise<void>;
  openPullRequest: (access: ServiceAccess, pullRequest: PullRequest) => Promise<string>;
}
