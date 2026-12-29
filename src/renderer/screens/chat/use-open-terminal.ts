import { useReport } from '../../app/use-note';

/** Goes on with the conversation of a project in Claude Code. */
export function useOpenTerminal(projectId: string) {
  const report = useReport();
  return async () => {
    report(await window.dalang.openChatTerminal({ projectId }));
  };
}
