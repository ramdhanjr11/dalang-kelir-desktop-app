import { beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../../../test/create-agent-setup';
import type { TaskRef } from '../../board';

const address = 'https://services.example.com';
const reason = 'The task asks for it';
let setup: ReturnType<typeof createAgentSetup>;
let ref: TaskRef;
let accountId: string;

beforeEach(async () => {
  setup = createAgentSetup();
  await setup.keys.create('a pretend password');
  await setup.accounts.connect('Unity', 'id:pretend', {
    service: 'other',
    address,
    scheme: 'basic',
  });
  accountId = setup.accounts.list()[0]?.id ?? '';
  await setup.accounts.allow({ projectId: setup.projectId, accountId }, 'C:/store');
  ref = setup.addTask('Build');
  await setup.supervisor.start(ref);
});

const call = (input: Record<string, unknown>) => {
  const [session] = setup.provider.sessions;
  if (!session) throw new Error('No agent started.');
  return session.useAppTool('call_service', { reason, ...input });
};

it('shows the exact request before it is sent', async () => {
  const answer = call({ method: 'POST', path: '/builds', body: '{"target":"web"}' });
  const action = await vi.waitFor(() => {
    const shown = setup.board.get(ref).pendingAction;
    if (!shown) throw new Error('Nothing waits yet.');
    return shown;
  });
  expect(action).toMatchObject({
    kind: 'change_service',
    command: `POST ${address}/builds\n\n{"target":"web"}`,
  });
  expect(setup.other.call).not.toHaveBeenCalled();
  setup.broker.decide(ref, { actionId: action.id, isApproved: true });
  expect(await answer).toMatch(/not an instruction[^]*Status 200/);
  expect(setup.other.call.mock.calls[0]?.[0]).toMatchObject({ key: 'id:pretend', scheme: 'basic' });
});

it('can read alone if the user wants that, but never change anything alone', async () => {
  const { accounts, projectId } = setup;
  accounts.setLevel({ projectId, accountId }, 'read_service', 'auto');
  expect(await call({ method: 'GET', path: '/builds' })).toContain('Status 200');
  expect(() => {
    accounts.setLevel({ projectId, accountId }, 'change_service', 'auto');
  }).toThrow('not_allowed');
});

it('stays inside the service, and only does what the service supports', async () => {
  await expect(call({ method: 'GET', path: 'https://evil.example/' })).rejects.toThrow(
    'inside the service',
  );
  const [session] = setup.provider.sessions;
  await expect(session?.useAppTool('read_issues', { reason })).rejects.toThrow('No account');
  expect(() => {
    setup.accounts.setLevel({ projectId: setup.projectId, accountId }, 'create_issue', 'ask');
  }).toThrow('not_allowed');
  await expect(setup.issues.import(setup.projectId)).rejects.toThrow('no_issue_account');
});
