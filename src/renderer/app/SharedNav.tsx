import type { ProjectSummary } from '../../shared/project';
import { Keys } from '../components/Keys';
import { useTexts } from '../i18n/language';
import { NeedsYouBadge } from '../screens/projects/NeedsYouBadge';
import { shortcuts } from './shortcuts';
import styles from './Sidebar.module.css';
import type { Screen } from './use-navigation';

/** What is about all projects and not about one. */
export const sharedScreens = ['inbox', 'usage', 'report', 'vault'] as const;
export type SharedScreen = (typeof sharedScreens)[number];

interface SharedNavProps {
  projects: ProjectSummary[];
  screen: Screen;
  onGoTo: (screen: SharedScreen) => void;
}

export function SharedNav({ projects, screen, onGoTo }: SharedNavProps) {
  const { inbox, usage, report, vault } = useTexts();
  const waiting = projects.reduce((count, { needsYou }) => count + needsYou, 0);
  const names = { inbox: inbox.open, usage: usage.open, report: report.open, vault: vault.open };
  return sharedScreens.map((name) => {
    const isInbox = name === 'inbox';
    return (
      <button
        key={name}
        type="button"
        className={styles['item']}
        aria-current={screen === name ? 'page' : undefined}
        aria-keyshortcuts={isInbox ? 'Control+I' : undefined}
        onClick={() => {
          onGoTo(name);
        }}
      >
        <span className={styles['text']}>{names[name]}</span>
        {isInbox && <NeedsYouBadge count={waiting} />}
        {isInbox && <Keys>{shortcuts.inbox}</Keys>}
      </button>
    );
  });
}
