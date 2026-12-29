import { expect, it, vi } from 'vitest';
import type { AppEvent, NewEvent } from '../../shared/events';
import { createServices } from '../create-services';
import { createEventBus } from './event-bus';
import { openDatabase } from './database';
import { createEventLog } from './event-log';
import { migrations } from './migrations';
import { createAgentSetup } from '../test/create-agent-setup';

const added = (name: string): NewEvent => ({
  type: 'project.added',
  version: 1,
  projectId: name,
  payload: { name, folder: `C:/${name}` },
});

function createBus() {
  const log = createEventLog(openDatabase(':memory:', migrations));
  const readAll = vi.spyOn(log, 'readAll');
  const bus = createEventBus(log);
  const follow = () => {
    const seen: string[] = [];
    const apply = ({ projectId }: AppEvent) => {
      seen.push(projectId);
    };
    bus.follow({ apply, reset: () => undefined });
    return seen;
  };
  return { bus, follow, readAll };
}

it('reads the log once for everything that starts together', async () => {
  const { bus, follow, readAll } = createBus();
  bus.record(added('store'), added('blog'));
  expect([follow(), follow(), follow()]).toEqual(Array(3).fill(['store', 'blog']));
  expect(readAll).toHaveBeenCalledTimes(1);
  await Promise.resolve();
  follow();
  expect(readAll).toHaveBeenCalledTimes(2);
});

it('gives a late follower what was recorded in between', () => {
  const { bus, follow } = createBus();
  bus.record(added('store'));
  const first = follow();
  bus.record(added('blog'));
  expect(follow()).toEqual(['store', 'blog']);
  expect(first).toEqual(['store', 'blog']);
});

it('is read once by the whole app', () => {
  const { database } = createAgentSetup();
  const log = createEventLog(database);
  const readAll = vi.spyOn(log, 'readAll');
  const setup = createAgentSetup();
  createServices({
    ...setup,
    bus: createEventBus(log),
    workspaces: {
      prepare: () => Promise.reject(new Error('Not used.')),
      follow: () => Promise.resolve(),
      save: () => Promise.resolve(),
    },
    isFolder: () => true,
    openDrive: () => {
      throw new Error('Not used.');
    },
  });
  expect(readAll).toHaveBeenCalledTimes(1);
});
