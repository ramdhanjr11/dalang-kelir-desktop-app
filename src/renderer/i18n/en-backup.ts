/** Texts of the encrypted backup. */
export const backup = {
  open: 'Backup',
  view: 'What to do',
  views: { export: 'Export', import: 'Import' },
  inside:
    'An encrypted copy of your projects: their names, folders, rules, permissions and repeating schedules.',
  never:
    'Not in the file: Boards, chats, project files, accounts, keys and your Claude sign-in. Set up sign-ins again on each computer.',
  password: 'Password',
  repeat: 'Password again',
  passwordHelp:
    'Keep it in your password manager. Without it, nobody can open the file, not even Dalang Kelir.',
  tooShort: (length: number) => `Use at least ${String(length)} characters.`,
  different: 'The two passwords are not the same.',
  missing: 'Enter the password of the backup.',
  save: 'Save encrypted backup',
  working: 'Working…',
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
