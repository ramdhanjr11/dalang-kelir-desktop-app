import { useHeldAnswer } from '../../app/use-held-answer';
import { useReport } from '../../app/use-note';
import { useStopAll } from '../../app/use-stop-all';
import type { SlashCommand } from './slash-commands';
import { useOpenTerminal } from './use-open-terminal';

/** What the chat can open around itself. */
export interface ChatActions {
  goTo: (screen: 'board' | 'report' | 'rules') => void;
  addTask: (draft: { status: 'issue' | 'todo'; title: string }) => void;
}

interface SlashOptions {
  projectId: string;
  actions: ChatActions;
  chooseModel: () => void;
  changeAccount: () => void;
}

/** Runs a command that was typed with a slash. */
export function useSlash({ projectId, actions, chooseModel, changeAccount }: SlashOptions) {
  const report = useReport();
  const stopAll = useStopAll(useHeldAnswer().undo);
  const startNew = async () => {
    const result = await window.dalang.handOverChat({ projectId });
    report(result, ({ rules }) => rules.newSessionReady);
  };
  const openTerminal = useOpenTerminal(projectId);
  const stop = async () => {
    await window.dalang.stopAnswer({ projectId });
    await stopAll();
  };
  return ({ name, title }: SlashCommand): void => {
    switch (name) {
      case 'model':
        chooseModel();
        break;
      case 'account':
        changeAccount();
        break;
      case 'new':
        void startNew();
        break;
      case 'terminal':
        void openTerminal();
        break;
      case 'task':
        actions.addTask({ status: 'todo', title });
        break;
      case 'issue':
        actions.addTask({ status: 'issue', title });
        break;
      case 'stop':
        void stop();
        break;
      default:
        actions.goTo(name);
    }
  };
}
