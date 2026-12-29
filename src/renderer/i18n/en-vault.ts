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
    'Every key in the Vault is deleted, and you connect your accounts again. This cannot be undone. Projects, chats and your Claude sign-in stay.',
  confirmStartOver: 'Delete all keys',
  startedOver: 'All stored keys are deleted.',
};
