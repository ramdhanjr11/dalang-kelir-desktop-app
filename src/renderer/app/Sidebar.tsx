import { useState } from 'react';
import type { ProjectSummary } from '../../shared/project';
import { Button } from '../components/Button';
import { GlassPanel } from '../components/GlassPanel';
import { Logo } from '../components/Logo';
import { useTexts } from '../i18n/language';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { BackupDialog } from '../screens/backup/BackupDialog';
import { ProjectList } from '../screens/projects/ProjectList';
import { SearchButton } from '../screens/search/SearchButton';
import { AwakeStatus } from './AwakeStatus';
import { NavItem } from './NavItem';
import { SharedNav, sharedScreens } from './SharedNav';
import styles from './Sidebar.module.css';
import { useCommands } from './use-commands';
import type { Navigation } from './use-navigation';
import { useStopAll } from './use-stop-all';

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
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const isAnyoneWorking = projects.some(
    ({ running, needsYou, isDalangThinking }) => running + needsYou > 0 || isDalangThinking,
  );
  const isSharedOpen = sharedScreens.some((name) => name === navigation.screen);
  const stopAll = useStopAll(onStopAll);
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
          <Logo className={styles['logo']} />
          Dalang Kelir
        </span>
        {current && <SearchButton commands={commands} />}
        <SharedNav projects={projects} screen={navigation.screen} onGoTo={navigation.goTo} />
        <NavItem icon="backup" text={backup.open} aria-haspopup="dialog" onClick={openBackup} />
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
          <AwakeStatus projects={projects} />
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
