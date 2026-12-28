import { useState } from 'react';
import type { Work } from '../../../shared/work';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import { ChangesView } from './ChangesView';
import { LogView } from './LogView';
import styles from './WorkPanel.module.css';

interface WorkPanelProps {
  projectId: string;
  work: Work;
  onLeave: (view: 'chat') => void;
}

export function WorkPanel({ projectId, work, onLeave }: WorkPanelProps) {
  const texts = useTexts();
  const [view, setView] = useState<'changes' | 'log'>('changes');
  return (
    <GlassPanel className={styles['panel']}>
      <div className={styles['switch']}>
        <Segmented
          label={texts.chat.view}
          value={view}
          onChange={setView}
          options={[
            { value: 'changes', text: texts.work.changes },
            { value: 'log', text: texts.work.log },
          ]}
        />
      </div>
      {view === 'changes' ? (
        <ChangesView projectId={projectId} taskId={work.task.id} />
      ) : (
        <LogView work={work} />
      )}
      <div className={styles['direction']}>
        <span>{texts.work.changeDirection}</span>
        <Button
          onClick={() => {
            onLeave('chat');
          }}
        >
          {texts.work.talkToDalang}
        </Button>
      </div>
    </GlassPanel>
  );
}
