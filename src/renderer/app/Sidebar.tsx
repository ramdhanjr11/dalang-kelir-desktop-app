import { useState } from 'react';
import type { ProjectSummary } from '../../shared/project';
import { Button } from '../components/Button';
import { GlassPanel } from '../components/GlassPanel';
import { Gunungan } from '../components/Gunungan';
import { useTexts } from '../i18n/language';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { BackupDialog } from '../screens/backup/BackupDialog';
import { NeedsYouBadge } from '../screens/projects/NeedsYouBadge';
import { ProjectList } from '../screens/projects/ProjectList';
import styles from './Sidebar.module.css';
import type { Screen } from './use-navigation';
import { useNote } from './use-note';

/** What is about all projects and not about one. */
const sharedScreens = ['inbox', 'usage', 'report'] as const;

interface SidebarProps {
  projects: ProjectSummary[];
  current: ProjectSummary | undefined;
  /** With a task, its agent is shown too. */
  onOpen: (projectId: string, taskId?: string) => void;
  screen: Screen;
  onGoTo: (screen: (typeof sharedScreens)[number]) => void;
  /** Called before all agents stop. */
  onStopAll: () => void;
}

export function Sidebar(props: SidebarProps) {
  const { projects, current, onOpen, screen, onGoTo, onStopAll } = props;
  const { report, inbox, usage, backup, board } = useTexts();
  const showNote = useNote();
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const isAnyoneWorking = projects.some(
    ({ running, needsYou, isDalangThinking }) => running + needsYou > 0 || isDalangThinking,
  );
  const waiting = projects.reduce((count, { needsYou }) => count + needsYou, 0);
  const isSharedOpen = sharedScreens.some((name) => name === screen);
  const stopAll = async () => {
    onStopAll();
    const result = await window.dalang.stopAll();
    showNote((all) => (result.ok ? all.board.stoppedAll : all.refusals[result.reason]));
  };
  return (
    <header className={styles['side']}>
      <GlassPanel className={styles['panel']}>
        <span className={styles['name']}>
          <Gunungan className={styles['logo']} />
          Dalang Kelir
        </span>
        {current &&
          sharedScreens.map((name) => (
            <button
              key={name}
              type="button"
              className={styles['item']}
              aria-current={screen === name ? 'page' : undefined}
              onClick={() => {
                onGoTo(name);
              }}
            >
              {{ inbox, usage, report }[name].open}
              {name === 'inbox' && <NeedsYouBadge count={waiting} />}
            </button>
          ))}
        <button
          type="button"
          className={styles['item']}
          aria-haspopup="dialog"
          onClick={() => {
            setIsBackupOpen(true);
          }}
        >
          {backup.open}
        </button>
        <div className={styles['projects']}>
          {current && (
            <ProjectList
              projects={projects}
              current={current}
              isCurrentOpen={!isSharedOpen}
              onOpen={onOpen}
            />
          )}
        </div>
        <div className={styles['controls']}>
          {isAnyoneWorking && (
            <Button variant="danger" onClick={() => void stopAll()}>
              {board.stopAll}
            </Button>
          )}
          <LanguageSwitch />
        </div>
      </GlassPanel>
      {isBackupOpen && (
        <BackupDialog
          hasProjects={projects.length > 0}
          onClose={() => {
            setIsBackupOpen(false);
          }}
        />
      )}
    </header>
  );
}
