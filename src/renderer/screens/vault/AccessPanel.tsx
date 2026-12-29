import { useState } from 'react';
import type { Account } from '../../../shared/account';
import type { Project } from '../../../shared/board';
import { GlassPanel } from '../../components/GlassPanel';
import { Select } from '../../components/Select';
import { useTexts } from '../../i18n/language';
import { AccessCard } from './AccessCard';
import styles from './AccountsPanel.module.css';

interface AccessPanelProps {
  accounts: Account[];
  projects: Project[];
  current: Project;
}

/** What agents of one project may do with every account. */
export function AccessPanel({ accounts, projects, current }: AccessPanelProps) {
  const texts = useTexts().vault;
  const [projectId, setProjectId] = useState(current.id);
  return (
    <GlassPanel className={styles['panel']}>
      <h2 className={styles['title']}>{texts.access}</h2>
      <Select
        label={texts.project}
        value={projectId}
        onChange={setProjectId}
        options={projects.map(({ id, name }) => ({ value: id, text: name }))}
      />
      <ul className={styles['list']}>
        {accounts.map((account) => (
          <li key={`${projectId} ${account.id}`}>
            <AccessCard account={account} projectId={projectId} />
          </li>
        ))}
      </ul>
      <p className={styles['soft']}>{texts.pushHelp}</p>
    </GlassPanel>
  );
}
