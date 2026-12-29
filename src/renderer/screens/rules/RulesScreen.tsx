import { useCallback, useState } from 'react';
import type { Project } from '../../../shared/board';
import type { Rules } from '../../../shared/rules';
import { useLoaded } from '../../app/use-loaded';
import { useReport } from '../../app/use-note';
import { Button } from '../../components/Button';
import { LoadMessage } from '../../components/LoadMessage';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import { ScheduleView } from '../schedule/ScheduleView';
import { AgentsPanel } from './AgentsPanel';
import { AlonePanel } from './AlonePanel';
import { AwakePanel } from './AwakePanel';
import { LimitsPanel } from './LimitsPanel';
import styles from './RulesScreen.module.css';

interface RulesScreenProps {
  project: Project;
  onLeave: () => void;
}

export function RulesScreen({ project, onLeave }: RulesScreenProps) {
  const texts = useTexts();
  const report = useReport();
  const [view, setView] = useState<'rules' | 'schedule'>('rules');
  const projectId = project.id;
  const load = useCallback(() => window.dalang.getRules({ projectId }), [projectId]);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const { rules, spentTodayUsd } = state.value;

  const change = (part: Partial<Rules>) => {
    void window.dalang.setRules({ projectId, rules: { ...rules, ...part } }).then((result) => {
      report(result);
    });
  };
  return (
    <div className={styles['screen']}>
      <Button className={styles['back']} onClick={onLeave}>
        <span aria-hidden="true">‹</span> {texts.work.back(project.name)}
      </Button>
      <div className={styles['heading']}>
        <div>
          <h1 className={styles['title']}>{texts[view].title}</h1>
          <p className={styles['help']}>{texts[view].help}</p>
        </div>
        <Segmented
          label={texts.schedule.view}
          value={view}
          onChange={setView}
          options={[
            { value: 'rules', text: texts.rules.title },
            { value: 'schedule', text: texts.schedule.title },
          ]}
        />
      </div>
      {view === 'schedule' ? (
        <ScheduleView projectId={projectId} />
      ) : (
        <div className={styles['columns']}>
          <AgentsPanel projectId={projectId} rules={rules} onChange={change} />
          <div className={styles['side']}>
            <LimitsPanel rules={rules} spentTodayUsd={spentTodayUsd} onChange={change} />
            <AlonePanel alone={rules.alone} onChange={change} />
            <AwakePanel key={projectId} projectId={projectId} />
          </div>
        </div>
      )}
    </div>
  );
}
