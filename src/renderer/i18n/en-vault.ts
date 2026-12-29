/** Texts of the Vault. */
export const vault = {
  open: 'Vault',
  title: 'Vault',
  help: 'Keys of your accounts, encrypted on this computer. Agents never see them.',
  empty: 'Choose a master password',
  emptyHelp:
    'It locks the keys, so a program that copies the file cannot read them. You type it once each time the app starts.',
  emptyWarning:
    'Keep it in your password manager. It is never saved here, so it cannot be recovered.',
  create: 'Create the Vault',
  created: 'The Vault is ready and unlocked.',
  locked: 'The Vault is locked',
  lockedHelp: 'Work that needs an account waits until you unlock it.',
  unlock: 'Unlock',
  unlocked: 'The Vault is unlocked.',
  isOpen: 'The Vault is unlocked',
  openHelp: 'It locks by itself when the app closes.',
  lock: 'Lock now',
  nowLocked: 'The Vault is locked.',
  forgot: 'Forgot the password?',
  unreadable: 'The stored keys cannot be opened',
  unreadableHelp:
    'The file is damaged, or it belongs to another user of this computer. Nothing was changed. If this stays, start over.',
  startOver: 'Start over',
  startOverTitle: 'Delete all stored keys?',
  startOverHelp:
    'Every key in the Vault is deleted, and you add a key to each account again. If your computers are connected, you also need the recovery key. This cannot be undone. Projects, chats, permissions and your Claude sign-in stay.',
  confirmStartOver: 'Delete all keys',
  startedOver: 'All stored keys are deleted.',
  accounts: 'Connected accounts',
  noAccounts: 'No account yet. Connect one, then choose which projects may use it.',
  connect: 'Connect GitHub',
  usedBy: (projects: string[]) =>
    projects.length > 0 ? `Used by ${projects.join(', ')}` : 'No project may use it yet',
  name: 'Name in Dalang Kelir',
  nameMissing: 'Give the account a name first.',
  token: 'Token',
  tokenMissing: 'Paste a token first.',
  tokenHelp:
    'Create a fine-grained token for only the repositories you need, with Issues and Pull requests set to “Read and write”.',
  makeToken: 'Create a token on GitHub',
  connecting: 'Connecting…',
  connectConfirm: 'Connect',
  connected: (name: string) => `${name} is connected. No project may use it yet.`,
  replace: 'Replace key',
  replaceOf: (name: string) => `Replace the key of ${name}`,
  replaceHelp: 'Use a new token of the same account. Permissions stay as they are.',
  replaced: (name: string) => `The key of ${name} is replaced.`,
  noKey: 'Its key is not on this computer yet.',
  addKey: 'Add key',
  addKeyOf: (name: string) => `Add the key of ${name}`,
  disconnect: 'Disconnect',
  disconnectOf: (name: string) => `Disconnect ${name}`,
  disconnectTitle: (name: string) => `Disconnect ${name}?`,
  loses: (projects: string[]) =>
    projects.length > 0
      ? `Agents in ${projects.join(', ')} lose access to this account.`
      : 'No project uses this account.',
  disconnectHelp:
    'Its key is deleted from every connected computer. The token still exists on GitHub until you delete it there.',
  disconnected: (name: string) => `${name} is disconnected.`,
  access: 'Permissions',
  project: 'Project',
  blocked: 'May not be used in this project',
  only: (repository: string) => `Only the repository ${repository}`,
  allow: 'Allow here',
  allowOf: (name: string) => `Allow ${name} in this project`,
  remove: 'Remove access',
  removeOf: (name: string) => `Remove access to ${name}`,
  actions: {
    read_issues: 'Read issues',
    create_issue: 'Create issues',
    open_pull_request: 'Open pull requests',
  },
  levels: { deny: 'Deny', ask: 'Ask', auto: 'Auto' },
  pushHelp:
    'Pushing uses the Git sign-in of this computer. You set it under Permissions on the Board. Agents cannot merge.',
};
