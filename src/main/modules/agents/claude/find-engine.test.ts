import { expect, test } from 'vitest';
import { findEngine } from './find-engine';

test('lets the Agent SDK find Claude Code while developing', () => {
  expect(findEngine({ isPackaged: false, resourcesPath: '/app' })).toBeUndefined();
});

test('finds Claude Code outside the archive of the installed app', () => {
  const path = findEngine({ isPackaged: true, resourcesPath: '/app' })?.replaceAll('\\', '/');
  expect(path).toMatch(/^\/app\/app\.asar\.unpacked\/.*\/claude-agent-sdk-[^/]+\/claude(\.exe)?$/);
});
