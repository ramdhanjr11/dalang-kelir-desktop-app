import type { additionRequests } from '../../shared/addition';
import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

/** What one agent does, and what becomes of its work. */
export function createWorkHandlers({
  inbox,
  work,
  workAdditions,
  supervisor,
  openTerminal,
}: Dependencies): Pick<
  Handlers,
  | 'getInbox'
  | 'getWork'
  | 'listChanges'
  | 'readChange'
  | 'openTerminal'
  | keyof typeof additionRequests
> {
  return {
    getInbox: () => inbox.read(),
    getWork: (ref) => work.read(ref),
    listChanges: (ref) => work.listChanges(ref),
    readChange: ({ path, ...ref }) => work.readChange(ref, path),
    getAddition: (ref) => workAdditions.check(ref),
    addToProject: ({ commit, ...ref }) => workAdditions.add(ref, commit),
    openTerminal: async (ref) => {
      await openTerminal(await supervisor.prepareFolder(ref));
      return null;
    },
  };
}
