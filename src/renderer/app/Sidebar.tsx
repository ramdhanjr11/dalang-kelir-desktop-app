import { useState } from 'react';
import type { ProjectSummary } from '../../shared/project';
import { Button } from '../components/Button';
import { GlassPanel } from '../components/GlassPanel';
import { Gunungan } from '../components/Gunungan';
import { useTexts } from '../i18n/language';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { BackupDialog } from '../screens/backup/BackupDialog';
import { ProjectList } from '../screens/projects/ProjectList';
import styles from './Sidebar.module.css';
import { useNote } from './use-note';

interface SidebarProps {
  projects: ProjectSummary[];
  current: ProjectSummary | undefined;
  /** With a task, its agent is shown too. */
  onOpen: (projectId: string, taskId?: string) => void;
  isReportOpen: boolean;
  onOpenReport: () => void;
}

export function Sidebar(props: SidebarProps) {
  const { projects, current, onOpen, isReportOpen, onOpenReport } = props;
  const { report, backup, board } = useTexts();
  const showNote = useNote();
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const isAnyoneWorking = projects.some(
    ({ running, needsYou, isDalangThinking }) => running + needsYou > 0 || isDalangThinking,
  );
  const stopAll = async () => {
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
        {current && (
          <button
            type="button"
            className={styles['item']}
            aria-current={isReportOpen ? 'page' : undefined}
            onClick={onOpenReport}
          >
            {report.open}
          </button>
        )}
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
              isCurrentOpen={!isReportOpen}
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
