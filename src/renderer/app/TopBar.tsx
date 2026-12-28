import type { ProjectSummary } from '../../shared/project';
import { GlassPanel } from '../components/GlassPanel';
import { Gunungan } from '../components/Gunungan';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { ProjectTabs } from '../screens/projects/ProjectTabs';
import styles from './TopBar.module.css';

interface TopBarProps {
  projects: ProjectSummary[];
  current: ProjectSummary | undefined;
  onOpen: (projectId: string) => void;
}

export function TopBar({ projects, current, onOpen }: TopBarProps) {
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
          <LanguageSwitch />
        </div>
      </GlassPanel>
    </header>
  );
}
