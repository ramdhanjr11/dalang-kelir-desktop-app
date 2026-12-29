/** Texts of the screen that connects the computers of one user. */
export const computers = {
  open: 'Computers',
  title: 'Computers',
  help: 'See the same projects, chats and Boards on every computer, through your own Google Drive. Everything is encrypted before it leaves this computer.',
  synced: (time: string) => `Everything is up to date. Last synced at ${time}.`,
  syncNow: 'Sync now',
  runsOn: (name: string) =>
    `The agents of this project run on ${name}. You can follow them here, and add or sort tasks. Talk to Dalang on that computer.`,
  runsNowhere:
    'This project is ready to move, so its agents run nowhere now. Choose where to go on.',
  outdated: 'Another computer has a newer Dalang Kelir',
  outdatedHelp:
    'Some of its changes cannot be read here yet. Install the same version on this computer. Your own changes are still shared.',
  conflicts: 'Changed on two computers',
  conflictsHelp: 'The later change is in use. Check whether it is the right one.',
  about: {
    priority: (project: string, task: string) => `${project}: priority of ${task}`,
    rules: (project: string) => `${project}: rules`,
    permissions: (project: string) => `${project}: permissions`,
  },
  usedFrom: (name: string) => `In use: the change from ${name}`,
  understood: 'I have checked them',
  locked: 'Unlock the Vault first',
  lockedHelp: 'The key for your computers is kept in the Vault.',
  openVault: 'Open the Vault',
  setUp: 'Connect this computer',
  way: 'How to connect',
  first: 'This is my first computer',
  another: 'I have a recovery key',
  secret: 'Google code',
  secretMissing: 'Paste the Google code first.',
  secretHelp:
    'Open Google Cloud, choose “Dalang Kelir Desktop”, then “Add secret”. Copy the new secret and paste it here. Never send it to anyone.',
  openGoogle: 'Open Google Cloud',
  recoveryKey: 'Recovery key',
  recoveryKeyMissing: 'Paste the recovery key first.',
  recoveryKeyHelp:
    'On a computer that is already connected, open Computers and choose “Copy recovery key”.',
  signIn: 'Sign in with Google',
  waiting: 'Finish the sign-in in your browser. Then come back here.',
  connected: 'This computer is connected.',
  yours: 'Your computers',
  thisOne: 'This computer',
  remove: 'Remove',
  removeOf: (name: string) => `Remove ${name}`,
  removeTitle: (name: string) => `Remove ${name}?`,
  removeHelp:
    'It can no longer read anything new. What it already has stays on it. Every other computer needs the new recovery key.',
  removeStolen:
    'If it was lost or stolen, also remove Dalang Kelir under “Third-party apps” in your Google account.',
  removed: (name: string) => `${name} is removed. Save the new recovery key.`,
  keep: 'Keep the recovery key safe',
  keepHelp:
    'Save it in your password manager. It connects a new computer, and nobody can restore it. Whoever has it and can open your Google Drive can read everything.',
  copy: 'Copy recovery key',
  copied: 'Recovery key copied. Paste it in your password manager.',
  shareKeys: 'API keys of accounts',
  shareKeysHelp:
    'Share the keys from the Vault with your other computers, encrypted. Switch it on there too. Claude sign-ins and SSH keys always stay where they are.',
  shareOff: 'Only here',
  shareOn: 'Share',
  shareKeysWarning:
    'A computer that you remove keeps the keys it already has. Replace them at the service if it was lost.',
  leave: 'Disconnect this computer',
  leaveTitle: 'Disconnect this computer?',
  leaveHelp:
    'The key is deleted from this computer. If this is your only computer, save the recovery key first, or nobody can open the data in Google Drive.',
  left: 'This computer is disconnected.',
  signedOut: 'Sign in with Google again',
  signedOutHelp:
    'Google ends a sign-in after a while, for now every 7 days. Your data and recovery key stay as they are.',
  keyChanged: 'There is a new recovery key',
  keyChangedHelp:
    'A computer was removed, so all others need the new key. Copy it on the computer that removed it.',
  useKey: 'Use this key',
  missing: 'The data in Google Drive is gone',
  missingHelp:
    'The folder “Dalang Kelir” was deleted or moved to the trash. Restore it in Google Drive, or disconnect this computer and start again.',
  offline: 'Google Drive did not answer',
  offlineHelp: 'Nothing was changed. Check the internet connection and try again.',
  checking: 'Looking at Google Drive…',
};
