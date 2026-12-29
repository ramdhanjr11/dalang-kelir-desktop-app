import type { ProjectSummary } from '../../shared/project';
import { Keys } from '../components/Keys';
import { useTexts } from '../i18n/language';
import { NeedsYouBadge } from '../screens/projects/NeedsYouBadge';
import { shortcuts } from './shortcuts';
import styles from './Sidebar.module.css';
import { useLoaded } from './use-loaded';
import type { Screen } from './use-navigation';

/** What is about all projects and not about one. */
export const sharedScreens = ['inbox', 'usage', 'report', 'vault', 'computers'] as const;
/** Another computer can bring the first project, so these work without one. */
const firstScreens: readonly string[] = ['vault', 'computers'];
export type SharedScreen = (typeof sharedScreens)[number];

const loadConflicts = () => window.dalang.getConflicts();

interface SharedNavProps {
  projects: ProjectSummary[];
  screen: Screen;
  onGoTo: (screen: SharedScreen) => void;
}

export function SharedNav({ projects, screen, onGoTo }: SharedNavProps) {
  const texts = useTexts();
  const waiting = projects.reduce((count, { needsYou }) => count + needsYou, 0);
  const { state } = useLoaded(loadConflicts);
  const conflicts = state.status === 'ready' ? state.value.length : 0;
  const shown = sharedScreens.filter((name) => projects.length > 0 || firstScreens.includes(name));
  return shown.map((name) => {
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
        <span className={styles['text']}>{texts[name].open}</span>
        {isInbox && <NeedsYouBadge count={waiting} />}
        {name === 'computers' && <NeedsYouBadge count={conflicts} />}
        {isInbox && <Keys>{shortcuts.inbox}</Keys>}
      </button>
    );
  });
}
