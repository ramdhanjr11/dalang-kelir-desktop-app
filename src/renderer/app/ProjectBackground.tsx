import { Gunungan } from '../components/Gunungan';
import styles from './ProjectBackground.module.css';

export function ProjectBackground() {
  return (
    <div className={styles['background']} aria-hidden="true">
      <Gunungan className={styles['main']} hasOrnament />
      <Gunungan className={styles['second']} />
    </div>
  );
}
