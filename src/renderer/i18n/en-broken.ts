/** Texts for when a part of the window or the whole window fails. */
export const broken = {
  title: 'This part could not be shown',
  help: 'Nothing was lost, and agents keep working. If it comes back, open Dalang Kelir again.',
  unreadable: (count: number) =>
    `${String(count)} saved ${count === 1 ? 'entry' : 'entries'} could not be read and ${count === 1 ? 'was' : 'were'} left out. Nothing was deleted. Check the permissions and rules of your projects.`,
  recovered: 'The window had stopped and was opened again. Agents kept working.',
};
