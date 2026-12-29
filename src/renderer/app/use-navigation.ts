import { useState } from 'react';

const STORAGE_KEY = 'panel';

/** What the middle of the window shows. */
export type Screen =
  'chat' | 'board' | 'work' | 'rules' | 'report' | 'inbox' | 'usage' | 'vault' | 'computers';
/** What the right part shows next to the chat. */
export type PanelTab = 'board' | 'agent' | 'changes';

interface Place {
  screen: Screen;
  tab: PanelTab;
  /** The task whose agent is shown. Without one it is the first that is working. */
  taskId?: string;
}

const start: Place = { screen: 'chat', tab: 'board' };

/** Where the user is in the app. This computer remembers if the right part is hidden. */
export function useNavigation() {
  const [place, setPlace] = useState(start);
  const [isPanelOpen, setIsPanelOpen] = useState(
    () => localStorage.getItem(STORAGE_KEY) !== 'closed',
  );
  const setPanel = (isOpen: boolean) => {
    localStorage.setItem(STORAGE_KEY, isOpen ? 'open' : 'closed');
    setIsPanelOpen(isOpen);
  };
  const { screen, tab, taskId } = place;
  const isAgentOpen = screen === 'work' || (screen === 'chat' && tab === 'agent' && isPanelOpen);
  return {
    ...place,
    /** The Inbox shows every task that waits. */
    isInSight: (id: string) => screen === 'inbox' || (isAgentOpen && id === taskId),
    isPanelOpen,
    setPanel,
    goTo: (screen: Exclude<Screen, 'work'>) => {
      setPlace({ ...place, screen });
    },
    openWork: (taskId: string) => {
      setPlace({ ...place, screen: 'work', taskId });
    },
    openTab: (tab: PanelTab, taskId = place.taskId) => {
      setPlace({ screen: 'chat', tab, ...(taskId && { taskId }) });
    },
    /** For another project, where nothing of the current one applies. */
    openProject: (taskId?: string) => {
      setPlace(taskId ? { screen: 'chat', tab: 'agent', taskId } : start);
      if (taskId) setPanel(true);
    },
  };
}
export type Navigation = ReturnType<typeof useNavigation>;
