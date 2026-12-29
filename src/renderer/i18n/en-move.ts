/** Texts for moving a project to another computer. */
export const move = {
  where: 'Where projects run',
  nowhere: 'Ready to move',
  release: 'Prepare to move',
  releaseOf: (name: string) => `Prepare to move ${name}`,
  releaseTitle: (name: string) => `Prepare to move ${name}?`,
  releaseHelp:
    'Agents and Dalang stop here, and their work is pushed. Then choose “Continue here” on the other computer.',
  unsent: (count: number) => {
    if (count === 0) return 'All work of the agents is already pushed.';
    return count === 1
      ? 'The work of 1 task will be pushed to its own branch.'
      : `The work of ${String(count)} tasks will be pushed, each to its own branch.`;
  },
  ownWork: (folder: string) =>
    `You have changes of your own in ${folder} that are not pushed. They stay on this computer.`,
  releasing: 'Pushing the work…',
  released: (name: string) => `${name} is ready. Choose “Continue here” on the other computer.`,
  take: 'Continue here',
  takeOf: (name: string) => `Continue ${name} here`,
  takeTitle: (name: string) => `Continue ${name} here?`,
  takeHelp:
    'Everything is ready. Choose the folder of this project on this computer. If there is none, clone its repository first.',
  notReleased: (computer: string) =>
    `${computer} has not prepared the move. Code that it has not pushed stays there. Only go on if you cannot use that computer now.`,
  noClaude: 'Claude Code is not signed in on this computer. Sign in first, or agents fail.',
  noKeys: (names: string[]) =>
    `The key is missing on this computer for: ${names.join(', ')}. Add it in the Vault, or agents wait for it.`,
  taking: 'Getting the work…',
  taken: (name: string) => `${name} now runs on this computer.`,
};
