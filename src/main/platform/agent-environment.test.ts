import { expect, it } from 'vitest';
import { createAgentEnvironment } from './agent-environment';

it('hides keys and the session that started the app', () => {
  const environment = createAgentEnvironment({
    PATH: 'C:/bin',
    GITHUB_TOKEN: 'secret',
    AWS_SECRET_ACCESS_KEY: 'secret',
    OPENAI_API_KEY: 'secret',
    ANTHROPIC_API_KEY: 'secret',
    CLAUDECODE: '1',
    ELECTRON_RUN_AS_NODE: '1',
  });
  expect(environment).toEqual({ PATH: 'C:/bin', CLAUDE_AGENT_SDK_CLIENT_APP: 'dalang-kelir' });
});
