const secretName = /(TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL|API_?KEY|ACCESS_KEY|PRIVATE_KEY)/i;
const parentSession = /^(CLAUDE_?CODE|CLAUDECODE|CLAUDE_AGENT|ANTHROPIC_|ELECTRON_)/i;

type Environment = Record<string, string | undefined>;

/**
 * What an agent process may know about this computer: no keys, and nothing from a Claude Code
 * or Electron process that started this app. Claude Code finds its own sign-in without help.
 */
export function createAgentEnvironment(environment: Environment): Environment {
  const allowed = Object.entries(environment).filter(
    ([name]) => !secretName.test(name) && !parentSession.test(name),
  );
  return { ...Object.fromEntries(allowed), CLAUDE_AGENT_SDK_CLIENT_APP: 'dalang-kelir' };
}
