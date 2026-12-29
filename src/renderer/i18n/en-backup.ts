/** Texts of the encrypted backup. */
export const backup = {
  open: 'Backup',
  view: 'What to do',
  views: { export: 'Export', import: 'Import' },
  inside:
    'An encrypted copy of your projects: their names, folders, rules, permissions and repeating schedules.',
  never:
    'Never in the file: Boards, chats, project files, servers, SSH keys and your Claude sign-in. Set those up again on each computer.',
  keys: 'Accounts and their API keys',
  leaveKeys: 'Leave out',
  includeKeys: 'Include',
  keysWarning:
    'Anyone with this file and its password can use these accounts. Choose a strong password. The Vault has to be unlocked.',
  keyStates: { new: 'is added with its key', needs_key: 'gets its key' },
  hasKey: { add: 'has a key here, which stays', replace: 'its key here is replaced' },
  keysHelp:
    'The Vault has to be unlocked. No project may use a new account until you allow it in the Vault.',
  passwordHelp:
    'Keep it in your password manager. Without it, nobody can open the file, not even Dalang Kelir.',
  save: 'Save encrypted backup',
  saved: (file: string) => `Encrypted backup saved as ${file}.`,
  importHelp: 'Choose a .dalang file. Nothing changes until you confirm.',
  choose: 'Choose file',
  look: 'Show what is in it',
  made: (computer: string, moment: string) => `Made on ${computer}, ${moment}.`,
  mode: 'How to import',
  modes: { add: 'Add new projects', replace: 'Also replace settings' },
  modeHelp: {
    add: 'Projects that are already here stay as they are.',
    replace: 'Settings here are replaced where they differ. Projects are never removed.',
  },
  isNew: 'New project',
  stays: 'Already here, stays as it is',
  same: 'Already here, with the same settings',
  replaced: 'Already here, these settings change',
  noFolder: 'Its folder is not on this computer. Choose one, or this project is left out.',
  chooseFolder: (name: string) => `Choose a folder for ${name}`,
  rules: 'Rules',
  permission: (kind: string, from: string, to: string) => `${kind}: ${from} → ${to}`,
  schedules: (added: number, removed: number) =>
    `Repeating schedules: ${String(added)} added, ${String(removed)} removed`,
  nothing: 'Nothing would change.',
  confirm: 'Import',
  confirmReplace: 'Import and replace',
  imported: 'Backup imported.',
};
