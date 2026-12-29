/** Texts of the screen with the rules of a project. */
export const rules = {
  title: 'Rules',
  help: 'How Dalang runs this project. Other projects keep their own rules.',
  agents: 'Agents and models',
  dalang: 'Dalang',
  dalangRole: 'Splits the work and talks to you',
  newSession: 'Start a new session',
  newSessionReady:
    'Your next message starts a new session. Dalang still gets the conversation so far.',
  newSessionHelp: 'For another Claude account, sign in to it first. Then start a new session.',
  modelOf: (name: string) => `Model of ${name}`,
  roleOf: (name: string) => `What ${name} works on`,
  roleExample: 'For example: pages and design',
  limitOf: (name: string) => `Limit of ${name}`,
  remove: (name: string) => `Remove ${name}`,
  add: 'Add an agent',
  limits: 'Limits',
  atOnce: 'Agents working at once',
  daily: 'Daily limit',
  noLimit: 'No limit',
  spentToday: (spent: string) => `${spent} spent today.`,
  limitHelp:
    'When a limit is reached, the work stops and asks you. Agents that work at the same time can go slightly over the daily limit. Amounts are estimates of Claude Code. With a Claude plan they are not an extra bill.',
  alone: 'What Dalang may do alone',
  decisions: {
    startTasks: 'Start tasks from Todo',
    approveIssues: 'Turn issues into todos',
    retryFailed: 'Retry failed work',
  },
  ask: 'Ask me',
  goAhead: 'Go ahead',
};
