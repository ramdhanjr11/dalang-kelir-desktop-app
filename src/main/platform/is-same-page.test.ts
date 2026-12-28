import { describe, expect, it } from 'vitest';
import { isSamePage } from './is-same-page';

const RELEASED = 'file:///C:/app/out/renderer/index.html';
const DEVELOPMENT = 'http://localhost:5173/';

describe('isSamePage', () => {
  it.each([
    [RELEASED, RELEASED],
    [DEVELOPMENT, DEVELOPMENT],
    [`${DEVELOPMENT}?reload=1`, DEVELOPMENT],
  ])('allows reloading %s', (target, current) => {
    expect(isSamePage(target, current)).toBe(true);
  });

  it.each([
    ['https://example.com/', RELEASED],
    ['file:///C:/Users/someone/secret.html', RELEASED],
    ['http://localhost:9999/', DEVELOPMENT],
    ['http://localhost:5173.example.com/', DEVELOPMENT],
    ['javascript:alert(1)', RELEASED],
    ['not a url', RELEASED],
    [RELEASED, ''],
  ])('refuses %s from %s', (target, current) => {
    expect(isSamePage(target, current)).toBe(false);
  });
});
