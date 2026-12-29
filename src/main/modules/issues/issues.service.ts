import { defaultAddresses, type Account } from '../../../shared/account';
import { Refusal } from '../../refusal';
import type { BoardService } from '../board';
import type { ProjectService } from '../projects';
import { ServiceError, type Accounts, type HostIssue, type Services } from '../vault';
import { cleanIssue, createIssueId } from './imported-issue';

interface IssueDependencies {
  board: BoardService;
  projects: ProjectService;
  accounts: Accounts;
  services: Services;
}

/** Brings issues from other services to the Board. They stay issues until the user approves. */
export class Issues {
  readonly #dependencies: IssueDependencies;

  constructor(dependencies: IssueDependencies) {
    this.#dependencies = dependencies;
  }

  /** The user asks for this, so `ask` is answered already. Returns how many are new. */
  async import(projectId: string): Promise<number> {
    const { projects, accounts } = this.#dependencies;
    const { id } = projects.get(projectId);
    const allowed = accounts
      .listFor(id)
      .filter((account) => accounts.findLevel(refOf(id, account), 'read_issues') !== 'deny');
    if (allowed.length === 0) throw new Refusal('no_issue_account');
    accounts.checkOpen();
    let added = 0;
    for (const account of allowed) added += await this.#importFrom(id, account);
    return added;
  }

  async #importFrom(projectId: string, account: Account): Promise<number> {
    const { board } = this.#dependencies;
    const { repository, issues } = await this.#read(projectId, account);
    let added = 0;
    // The newest comes first at the service and last on the Board, like every other card.
    for (const { number, ...text } of issues.toReversed()) {
      const source = describeSource(account, repository, number);
      const isNew = board.addOnce(projectId, createIssueId(projectId, source), {
        ...cleanIssue(text),
        status: 'issue',
        priority: 'medium',
        source,
      });
      if (isNew) added += 1;
    }
    return added;
  }

  async #read(
    projectId: string,
    account: Account,
  ): Promise<{ repository: string; issues: HostIssue[] }> {
    const { accounts, services } = this.#dependencies;
    try {
      return await accounts.use(refOf(projectId, account), async (access) => ({
        repository: access.repository,
        issues:
          account.service === 'other' || account.service === 'ssh'
            ? []
            : await services[account.service].listIssues(access),
      }));
    } catch (error) {
      if (!(error instanceof ServiceError)) throw error;
      throw new Refusal(error.status === 0 ? 'no_connection' : 'issues_refused');
    }
  }
}

function describeSource({ service, address }: Account, repository: string, number: number) {
  if (service !== 'gitlab') return { kind: 'github' as const, repository, number };
  const isOwn = address !== defaultAddresses.gitlab;
  return { kind: service, repository, number, ...(isOwn && { address }) };
}

const refOf = (projectId: string, { id: accountId }: Account) => ({ projectId, accountId });
