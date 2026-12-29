import { useState } from 'react';
import type { ProjectSummary } from '../../shared/project';
import { Button } from '../components/Button';
import { GlassPanel } from '../components/GlassPanel';
import { Gunungan } from '../components/Gunungan';
import { useTexts } from '../i18n/language';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { BackupDialog } from '../screens/backup/BackupDialog';
import { ProjectList } from '../screens/projects/ProjectList';
import { SearchButton } from '../screens/search/SearchButton';
import { SharedNav, sharedScreens } from './SharedNav';
import styles from './Sidebar.module.css';
import { useCommands } from './use-commands';
import type { Navigation } from './use-navigation';
import { useNote } from './use-note';

interface SidebarProps {
  projects: ProjectSummary[];
  current: ProjectSummary | undefined;
  /** With a task, its agent is shown too. */
  onOpen: (projectId: string, taskId?: string) => void;
  navigation: Navigation;
  /** Called before all agents stop. */
  onStopAll: () => void;
}

export function Sidebar(props: SidebarProps) {
  const { projects, current, onOpen, navigation, onStopAll } = props;
  const { backup, board } = useTexts();
  const showNote = useNote();
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const isAnyoneWorking = projects.some(
    ({ running, needsYou, isDalangThinking }) => running + needsYou > 0 || isDalangThinking,
  );
  const isSharedOpen = sharedScreens.some((name) => name === navigation.screen);
  const stopAll = async () => {
    onStopAll();
    const result = await window.dalang.stopAll();
    showNote((all) => (result.ok ? all.board.stoppedAll : all.refusals[result.reason]));
  };
  const openBackup = () => {
    setIsBackupOpen(true);
  };
  const commands = useCommands({
    projects,
    current,
    navigation,
    onOpen,
    onOpenBackup: openBackup,
    onStopAll: isAnyoneWorking ? () => void stopAll() : undefined,
  });
  return (
    <header className={styles['side']}>
      <GlassPanel className={styles['panel']}>
        <span className={styles['name']}>
          <Gunungan className={styles['logo']} />
          Dalang Kelir
        </span>
        {current && (
          <>
            <SearchButton commands={commands} />
            <SharedNav projects={projects} screen={navigation.screen} onGoTo={navigation.goTo} />
          </>
        )}
        <button
          type="button"
          className={styles['item']}
          aria-haspopup="dialog"
          onClick={openBackup}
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
