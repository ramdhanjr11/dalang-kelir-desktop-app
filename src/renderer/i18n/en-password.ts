/** Texts of every form with a password. */
export const password = {
  name: 'Password',
  repeat: 'Password again',
  tooShort: (length: number) => `Use at least ${String(length)} characters.`,
  different: 'The two passwords are not the same.',
  missing: 'Enter the password first.',
  working: 'Working…',
  show: 'Show what is typed',
  hide: 'Hide what is typed',
};
