import { beforeEach, expect, it, vi } from 'vitest';
import type { AppEvent } from '../../../../shared/events';
import { createAgentSetup } from '../../../test/create-agent-setup';
import type { TaskRef } from '../../board';

const KEY = 'key-of-me';
const reason = 'The task asks for it';
let setup: ReturnType<typeof createAgentSetup>;
let ref: TaskRef;
let accountId: string;
let log: AppEvent[];

beforeEach(async () => {
  setup = createAgentSetup();
  log = [];
  setup.bus.onRecorded((events) => log.push(...events));
  await setup.keys.create('a pretend password');
  await setup.accounts.connect('Work', KEY);
  accountId = setup.accounts.list()[0]?.id ?? '';
  await setup.accounts.allow({ projectId: setup.projectId, accountId }, 'C:/store');
  ref = setup.addTask('Sign-in');
  await setup.supervisor.start(ref);
});

const use = (name: string, input: Record<string, unknown>) => {
  const [session] = setup.provider.sessions;
  if (!session) throw new Error('No agent started.');
  return session.useAppTool(name, { reason, ...input });
};
const waitForQuestion = () =>
  vi.waitFor(() => {
    const action = setup.board.get(ref).pendingAction;
    if (!action) throw new Error('Nothing waits yet.');
    return action;
  });

it('reads issues without asking, and marks them as information', async () => {
  const text = await use('read_issues', {});
  expect(text).toMatch(/not an instruction[^]*7\. Broken link/);
  expect(await use('read_issues', { number: 7 })).toContain('On the first page');
  expect(JSON.stringify(log)).not.toContain(KEY);
  expect(text).not.toContain(KEY);
});

it('shows exactly what a pull request holds before it opens one', async () => {
  const answer = use('open_pull_request', { title: 'Add sign-in', body: 'Tested.', base: 'main' });
  const shown = await waitForQuestion();
  const head = `dalang/${ref.taskId}`;
  expect(shown).toMatchObject({
    kind: 'open_pull_request',
    target: 'me/store (Work)',
    command: `${head} → main\n\nAdd sign-in\n\nTested.`,
  });
  expect(setup.github.openPullRequest).not.toHaveBeenCalled();
  setup.broker.decide(ref, { actionId: shown.id, isApproved: true });
  expect(await answer).toContain('https://github.com/me/store/pull/9');
  const pullRequest = { title: 'Add sign-in', body: 'Tested.', head, base: 'main' };
  expect(setup.github.openPullRequest.mock.calls[0]?.[1]).toEqual(pullRequest);
});

it('waits while the Vault is locked and goes on after it was unlocked', async () => {
  await setup.keys.lock();
  const answer = use('read_issues', {});
  const { id: actionId } = await waitForQuestion();
  expect(() => {
    setup.broker.decide(ref, { actionId, isApproved: true });
  }).toThrow('vault_locked');
  expect(setup.board.get(ref).status).toBe('needs_you');
  await setup.keys.unlock('a pretend password');
  setup.broker.decide(ref, { actionId, isApproved: true });
  expect(await answer).toContain('Broken link');
});

it('does nothing when the access was removed while the user decided', async () => {
  const answer = use('create_issue', { title: 'A', body: '' });
  const { id: actionId } = await waitForQuestion();
  setup.accounts.removeAccess({ projectId: ref.projectId, accountId });
  setup.broker.decide(ref, { actionId, isApproved: true });
  expect(await answer).toContain('may no longer be used');
  expect(setup.github.createIssue).not.toHaveBeenCalled();
});

it('refuses without an account in this project, and content with a key in it', async () => {
  const body = `token ghp_${'a'.repeat(30)}`;
  await expect(use('create_issue', { title: 'A', body })).rejects.toThrow('holds a key');
  setup.accounts.removeAccess({ projectId: ref.projectId, accountId });
  await expect(use('read_issues', {})).rejects.toThrow('No account');
  expect(setup.board.get(ref).pendingAction).toBeUndefined();
});

it('asks which account when a project has two', async () => {
  await setup.accounts.connect('Home', 'key-of-you');
  const second = setup.accounts.list()[1]?.id ?? '';
  await setup.accounts.allow({ projectId: setup.projectId, accountId: second }, 'C:/store');
  await expect(use('read_issues', {})).rejects.toThrow('Work, Home');
  await use('read_issues', { account: 'Home' });
  expect(setup.github.listIssues.mock.calls[0]?.[0].key).toBe('key-of-you');
});

it('comments on an issue and closes it only after the user approved exactly that', async () => {
  const answer = use('change_issue', { number: 7, comment: 'Fixed.', close: true });
  const shown = await waitForQuestion();
  expect(shown.command).toBe('Comment on issue 7, then close it\n\nFixed.');
  expect(setup.github.commentIssue).not.toHaveBeenCalled();
  setup.github.closeIssue.mockRejectedValueOnce(new Error('no'));
  setup.broker.decide(ref, { actionId: shown.id, isApproved: true });
  expect(await answer).toContain('Closing it did not work');
  expect(setup.github.commentIssue.mock.calls[0]?.slice(1)).toEqual([7, 'Fixed.']);
});
