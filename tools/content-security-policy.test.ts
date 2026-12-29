import { describe, expect, it } from 'vitest';
import { buildPolicy } from './content-security-policy';

describe('buildPolicy', () => {
  it('allows only the app itself in a released build', () => {
    const policy = buildPolicy(false);

    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("script-src 'self';");
    expect(policy).not.toContain('unsafe');
    expect(policy).not.toContain('connect-src');
  });

  it('allows live reload in development, but no outside address', () => {
    const policy = buildPolicy(true);

    expect(policy).toContain("connect-src 'self' ws://localhost:*");
    expect(policy).not.toContain('https:');
  });
});
