import type { ReactNode } from 'react';
import { GlassPanel } from '../../components/GlassPanel';
import { joinClasses } from '../../components/join-classes';
import styles from './ComputersScreen.module.css';

interface StatePanelProps {
  title: string;
  help?: string;
  children?: ReactNode;
}

/** One thing to do or to know, in the middle of the screen. */
export function StatePanel({ title, help, children }: StatePanelProps) {
  return (
    <GlassPanel className={joinClasses(styles['panel'], styles['narrow'])}>
      <div>
        <h2 className={styles['name']}>{title}</h2>
        {help && <p>{help}</p>}
      </div>
      {children}
    </GlassPanel>
  );
}
