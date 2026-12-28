import { useState } from 'react';
import type { ProjectSummary } from '../../shared/project';
import { Button } from '../components/Button';
import { GlassPanel } from '../components/GlassPanel';
import { Gunungan } from '../components/Gunungan';
import { useTexts } from '../i18n/language';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { BackupDialog } from '../screens/backup/BackupDialog';
import { ProjectTabs } from '../screens/projects/ProjectTabs';
import styles from './TopBar.module.css';

interface TopBarProps {
  projects: ProjectSummary[];
  current: ProjectSummary | undefined;
  onOpen: (projectId: string) => void;
  isReportOpen: boolean;
  onOpenReport: () => void;
}

export function TopBar(props: TopBarProps) {
  const { projects, current, onOpen, isReportOpen, onOpenReport } = props;
  const { report, backup } = useTexts();
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  return (
    <header>
      <GlassPanel className={styles['bar']}>
        <Gunungan className={styles['logo']} />
        <span className={styles['name']}>
          Dalang
          <br />
          Kelir
        </span>
        {current && <ProjectTabs projects={projects} current={current} onOpen={onOpen} />}
        <div className={styles['controls']}>
          {current && (
            <Button aria-pressed={isReportOpen} onClick={onOpenReport}>
              {report.open}
            </Button>
          )}
          <Button
            onClick={() => {
              setIsBackupOpen(true);
            }}
          >
            {backup.open}
          </Button>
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
