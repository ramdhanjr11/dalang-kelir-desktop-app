import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createAgentSetup } from '../../test/create-agent-setup';
import { defaultRules } from '../../../shared/rules';

const day = '2026-01-05';
const language = 'en' as const;
let setup: ReturnType<typeof createAgentSetup>;
let projectId: string;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 0, 5, 9) });
  setup = createAgentSetup();
  projectId = setup.projectId;
});
afterEach(() => {
  vi.useRealTimers();
});

const write = () => setup.reportWriter.write({ projectId, day, language });
const writer = () => {
  const session = setup.provider.sessions.at(-1);
  if (!session) throw new Error('Nobody writes.');
  return session;
};
const points = (text: string) => ({ done: [{ title: 'Sign-in', text }], inProgress: [], next: [] });
const written = () => setup.reports.read(day, language).groups[0]?.written;

it('writes from the saved data, without any other tool', async () => {
  const github = { kind: 'github', number: 84, repository: 'me/store' } as const;
  setup.addTask('Sign-in', { description: 'Let people sign in.', source: github });
  setup.reports.addWork({ projectId, day, text: 'Called the shop' });
  const result = write();
  const { options, received } = writer();
  expect(options.builtInTools).toEqual([]);
  expect(options.appTools.map(({ name }) => name)).toEqual(['write_report']);
  expect(options.instructions).toContain('Write in English');
  expect(JSON.parse(received[0] ?? '')).toMatchObject({
    project: 'Store',
    tasks: [{ title: 'Sign-in', state: 'planned, not started', issue: '#84 in me/store' }],
    ownWork: ['Called the shop'],
  });
  await writer().useAppTool('write_report', points('People can sign in (#84).'));
  writer().emit({ type: 'turn_ended', costUsd: 0.02 });
  expect(await result).toEqual({});
  expect(writer().isStopped).toBe(true);
  expect(written()).toEqual({ points: points('People can sign in (#84).'), laterIds: [] });
  expect(setup.reports.read(day, 'id').groups[0]?.written).toBeUndefined();
  expect(setup.spending.read(projectId)).toBeCloseTo(0.02);
});

it('refuses numbers that are not in the saved data, and points that are too long', async () => {
  setup.addTask('Sign-in');
  const result = write();
  await expect(writer().useAppTool('write_report', points('Done in PR #7.'))).rejects.toThrow('#7');
  await expect(writer().useAppTool('write_report', points('a'.repeat(161)))).rejects.toThrow();
  writer().emit({ type: 'turn_ended', costUsd: 0.02 });
  expect(await result).toEqual({ failure: 'stopped_unexpectedly' });
  expect(written()).toBeUndefined();
});

it('says why it could not write, and gives up after a while', async () => {
  setup.addTask('Sign-in');
  const first = write();
  writer().emit({ type: 'failed', reason: 'signed_out', detail: '' });
  expect(await first).toEqual({ failure: 'signed_out' });
  const second = write();
  await vi.advanceTimersByTimeAsync(3 * 60_000);
  expect(await second).toEqual({ failure: 'overloaded' });
  expect(writer().isStopped).toBe(true);
});

it('writes the same report only once at a time, and not over the daily limit', async () => {
  setup.addTask('Sign-in');
  const both = [write(), write()];
  expect(setup.provider.sessions).toHaveLength(1);
  await writer().useAppTool('write_report', points('It works.'));
  writer().emit({ type: 'turn_ended', costUsd: 0.3 });
  await Promise.all(both);
  setup.rules.set(projectId, { ...defaultRules, dailyLimitUsd: 0.2 });
  await expect(write()).rejects.toThrow('daily_limit');
  await expect(
    setup.reportWriter.write({ projectId, day: '2026-01-01', language }),
  ).rejects.toThrow();
});

it('keeps what the user made of it, and shows later own work apart', async () => {
  setup.addTask('Sign-in');
  const result = write();
  await writer().useAppTool('write_report', points('It works.'));
  writer().emit({ type: 'turn_ended', costUsd: 0 });
  await result;
  setup.reports.addWork({ projectId, day, text: 'Called the shop' });
  setup.reports.edit({ projectId, day, language, text: 'All good.' });
  const { lines, written: text } = setup.reports.read(day, language).groups[0] ?? {};
  const later = lines?.find((line) => line.text === 'Called the shop')?.id;
  expect(text).toEqual({ text: 'All good.', laterIds: [later] });
  expect(createAgentSetup(setup.database).reports.read(day, language).groups[0]?.written).toEqual(
    text,
  );
  setup.reports.edit({ projectId, day, language, text: '' });
  expect(written()).toBeUndefined();
});
