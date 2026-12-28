import { useCallback } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { GlassPanel } from '../../components/GlassPanel';
import { LoadMessage } from '../../components/LoadMessage';
import { useTexts } from '../../i18n/language';
import styles from '../rules/RulesScreen.module.css';
import { ScheduleForm } from './ScheduleForm';
import { ScheduleList } from './ScheduleList';

export function ScheduleView({ projectId }: { projectId: string }) {
  const texts = useTexts().schedule;
  const loadSchedules = useCallback(() => window.dalang.getSchedules({ projectId }), [projectId]);
  const loadBoard = useCallback(() => window.dalang.getBoard({ projectId }), [projectId]);
  const schedules = useLoaded(loadSchedules);
  const board = useLoaded(loadBoard);
  if (schedules.state.status !== 'ready') {
    return <LoadMessage status={schedules.state.status} onRetry={schedules.refresh} />;
  }
  if (board.state.status !== 'ready') {
    return <LoadMessage status={board.state.status} onRetry={board.refresh} />;
  }
  return (
    <div className={styles['columns']}>
      <GlassPanel className={styles['panel']}>
        <h2>{texts.all}</h2>
        <ScheduleList projectId={projectId} schedules={schedules.state.value} />
      </GlassPanel>
      <GlassPanel className={styles['panel']}>
        <h2>{texts.add}</h2>
        <ScheduleForm projectId={projectId} tasks={board.state.value.tasks} />
      </GlassPanel>
    </div>
  );
}
