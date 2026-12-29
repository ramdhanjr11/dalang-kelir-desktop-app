import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../../../test/create-agent-setup';
import { HOST_KEY } from '../../../test/create-pretend-services';
import type { TaskRef } from '../../board';
import { ServiceError, writeServerKey } from '../../vault';

const reason = 'The task asks for it';
const address = 'ssh://deploy@web.example.com:22';
let setup: ReturnType<typeof createAgentSetup>;
let ref: TaskRef;
let accountId: string;
const here = () => ({ projectId: setup.projectId, accountId });

async function setUp(folder = "/srv/it's a store") {
  setup = createAgentSetup();
  await setup.keys.create('a pretend password');
  const key = writeServerKey({ hostKey: HOST_KEY });
  await setup.accounts.connect('Web server', key, { service: 'ssh', address });
  accountId = setup.accounts.list()[0]?.id ?? '';
  await setup.accounts.allow(here(), 'C:/store', folder);
  ref = setup.addTask('Look at the log');
  await setup.supervisor.start(ref);
  setup.ssh.run.mockClear();
}
beforeEach(() => setUp());

const use = async (tool: string, input: Record<string, unknown>) =>
  setup.provider.sessions[0]?.useAppTool(tool, { reason, ...input });

const waitForAction = () =>
  vi.waitFor(() => {
    const action = setup.board.get(ref).pendingAction;
    if (!action) throw new Error('Nothing waits yet.');
    return action;
  });

it('shows the exact command and runs only that', async () => {
  const answer = use('run_on_server', { command: 'sudo systemctl restart store' });
  const action = await waitForAction();
  const command = "cd -- '/srv/it'\\''s a store' || exit 1\nsudo systemctl restart store";
  expect(action).toMatchObject({ kind: 'run_on_server', command });
  expect(setup.ssh.run).not.toHaveBeenCalled();
  setup.broker.decide(ref, { actionId: action.id, isApproved: true });
  expect(await answer).toContain('done on the server');
  expect(setup.ssh.run.mock.calls[0]?.[1]).toBe(command);
});

it('never runs a command alone, but can read alone if the user wants that', async () => {
  const { accounts } = setup;
  expect(() => {
    accounts.setLevel(here(), 'run_on_server', 'auto');
  }).toThrow('not_allowed');
  accounts.setLevel(here(), 'read_server', 'auto');
  expect(await use('read_server', { path: 'logs/today.log' })).toContain('done on the server');
});

it('refuses secrets, a second line, and SSH on this computer', async () => {
  await expect(use('read_server', { path: 'config/.env' })).rejects.toThrow('secrets');
  await expect(use('run_on_server', { command: 'ls\nrm -r .' })).rejects.toThrow('one line');
  for (const command of ['ssh web', 'cmd /c "ssh.exe web"', 'cat ~/.ssh/config', 'a|scp b c:']) {
    await expect(use('run_command', { command })).rejects.toThrow('Do not use SSH');
  }
  // Commands are off in a new project, so this one gets as far as the permission.
  expect(await use('run_command', { command: 'npm run test:ssh-page' })).toContain('Not allowed');
});

it('tells the agent when the server is another one', async () => {
  setup.accounts.setLevel(here(), 'read_server', 'auto');
  setup.ssh.run.mockRejectedValueOnce(new ServiceError(495, 'Another fingerprint.'));
  expect(await use('read_server', {})).toBe('It did not work. Another fingerprint.');
});

it('needs a folder on the server', async () => {
  setup.accounts.removeAccess(here());
  await expect(setup.accounts.allow(here(), 'C:/store')).rejects.toThrow('not_allowed');
});

// The command is for a server with Linux. Docker runs this test, Windows does not.
it.skipIf(process.platform === 'win32')('reads inside the folder only', async () => {
  const base = mkdtempSync(join(tmpdir(), 'dalang-server-'));
  try {
    mkdirSync(join(base, 'store/logs'), { recursive: true });
    mkdirSync(join(base, 'store-2'));
    writeFileSync(join(base, 'store/logs/a.log'), 'inside');
    writeFileSync(join(base, 'store-2/b.log'), 'other');
    symlinkSync(join(base, 'store-2'), join(base, 'store/link'));
    await setUp(join(base, 'store'));
    setup.accounts.setLevel(here(), 'read_server', 'auto');
    setup.ssh.run.mockImplementation((_access, command) => {
      const { status, stdout, stderr } = spawnSync('sh', ['-c', command], { encoding: 'utf8' });
      return Promise.resolve({ exitCode: status, output: stdout + stderr });
    });
    expect(await use('read_server', { path: 'logs/a.log' })).toContain('inside');
    expect(await use('read_server', {})).toContain('logs');
    for (const path of ['link/b.log', '../store-2/b.log', '/etc/hostname', "';id;'"]) {
      const answer = await use('read_server', { path });
      expect(answer).toMatch(/Outside the folder|No such file/);
    }
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
