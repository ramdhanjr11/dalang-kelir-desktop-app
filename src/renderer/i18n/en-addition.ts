/** Texts about bringing finished work into the project. */
export const addition = {
  add: 'Add to project',
  adding: 'Adding…',
  help: (target: string) =>
    `This work is finished, but not in your project yet. Look at the changes, then add them to ${target}. Nothing is pushed.`,
  done: (target: string) => `The work is in your project now, on ${target}.`,
  doneWithCopy: (target: string) =>
    `The work is in your project now, on ${target}. The separate copy stays, because it is in use or has files that are saved nowhere else.`,
  added: 'This work is in your project.',
  inProject: 'In the project',
  noBranch:
    'Your project folder is not on a branch, so the work could get lost there. Switch to a branch first, for example main.',
  conflict: 'This cannot be added by itself',
  conflictHelp: (target: string) =>
    `${target} has changed in the same places since this task started. Nothing was changed, and the work is kept. It is about:`,
  conflictNext:
    'Ask Dalang for a new task that makes this change again, or combine both yourself with this command in the project folder:',
};
