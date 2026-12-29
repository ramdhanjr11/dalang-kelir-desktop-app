import type { ProjectSummary } from '../../shared/project';
import type { Texts } from '../i18n/en';
import { useTexts } from '../i18n/language';
import { findShown } from '../screens/projects/find-shown';
import type { Command } from '../screens/search/find-commands';
import { projectShortcut, shortcuts } from './shortcuts';
import type { Navigation, PanelTab, Screen } from './use-navigation';

interface CommandOptions {
  projects: ProjectSummary[];
  current: ProjectSummary | undefined;
  navigation: Navigation;
  onOpen: (projectId: string) => void;
  onOpenBackup: () => void;
  /** Missing when nobody is working. */
  onStopAll: (() => void) | undefined;
}

function listScreens(navigation: Navigation, detail: string, texts: Texts): Command[] {
  const goTo = (screen: Exclude<Screen, 'work'>) => () => {
    navigation.goTo(screen);
  };
  const openTab = (tab: PanelTab) => () => {
    navigation.openTab(tab);
    navigation.setPanel(true);
  };
  const tabs = {
    board: texts.board.name,
    agent: texts.workspace.agent,
    changes: texts.work.changes,
  };
  return [
    { id: 'inbox', name: texts.inbox.open, keys: shortcuts.inbox, run: goTo('inbox') },
    { id: 'usage', name: texts.usage.open, run: goTo('usage') },
    { id: 'report', name: texts.report.open, run: goTo('report') },
    { id: 'vault', name: texts.vault.open, run: goTo('vault') },
    { id: 'computers', name: texts.computers.open, run: goTo('computers') },
    { id: 'chat', name: texts.search.chat, detail, run: goTo('chat') },
    ...(['board', 'agent', 'changes'] as const).map((tab) => ({
      id: tab,
      name: tabs[tab],
      detail,
      keys: shortcuts[tab],
      run: openTab(tab),
    })),
    { id: 'full', name: texts.workspace.fullBoard, detail, run: goTo('board') },
    { id: 'rules', name: texts.rules.title, detail, run: goTo('rules') },
  ];
}

/** Everything that can be reached without the mouse. The one place that gives out shortcuts. */
export function useCommands(options: CommandOptions): Command[] {
  const { projects, current, navigation, onOpen, onOpenBackup, onStopAll } = options;
  const texts = useTexts();
  if (!current) return [];
  const shown = findShown(projects, current);
  const others = projects.filter((project) => !shown.includes(project));
  return [
    ...listScreens(navigation, current.name, texts),
    ...[...shown, ...others].map(({ id, name }, index) => ({
      id: `project ${id}`,
      name,
      detail: texts.search.project,
      ...(index < shown.length && { keys: projectShortcut(index) }),
      run: () => {
        onOpen(id);
      },
    })),
    { id: 'backup', name: texts.backup.open, run: onOpenBackup },
    ...(onStopAll ? [{ id: 'stop', name: texts.board.stopAll, run: onStopAll }] : []),
  ];
}
