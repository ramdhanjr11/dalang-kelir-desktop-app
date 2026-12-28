import { useCallback } from 'react';
import type { Project } from '../../../shared/board';
import type { Rules } from '../../../shared/rules';
import { useLoaded } from '../../app/use-loaded';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { LoadMessage } from '../../components/LoadMessage';
import { useTexts } from '../../i18n/language';
import { AgentsPanel } from './AgentsPanel';
import { AlonePanel } from './AlonePanel';
import { LimitsPanel } from './LimitsPanel';
import styles from './RulesScreen.module.css';

interface RulesScreenProps {
  project: Project;
  onLeave: () => void;
}

export function RulesScreen({ project, onLeave }: RulesScreenProps) {
  const texts = useTexts();
  const showNote = useNote();
  const projectId = project.id;
  const load = useCallback(() => window.dalang.getRules({ projectId }), [projectId]);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const { rules, spentTodayUsd } = state.value;

  const change = (part: Partial<Rules>) => {
    void window.dalang.setRules({ projectId, rules: { ...rules, ...part } }).then((result) => {
      if (!result.ok) showNote(({ refusals }) => refusals[result.reason]);
    });
  };
  return (
    <div className={styles['screen']}>
      <Button className={styles['back']} onClick={onLeave}>
        <span aria-hidden="true">‹</span> {texts.work.back(project.name)}
      </Button>
      <div>
        <h1 className={styles['title']}>{texts.rules.title}</h1>
        <p className={styles['help']}>{texts.rules.help}</p>
      </div>
      <div className={styles['columns']}>
        <AgentsPanel projectId={projectId} rules={rules} onChange={change} />
        <div className={styles['side']}>
          <LimitsPanel rules={rules} spentTodayUsd={spentTodayUsd} onChange={change} />
          <AlonePanel alone={rules.alone} onChange={change} />
        </div>
      </div>
    </div>
  );
}
