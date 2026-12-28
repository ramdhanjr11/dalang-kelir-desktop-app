import { Gunungan } from '../components/Gunungan';
import styles from './ProjectBackground.module.css';

/** In design/tokens.css. */
const COLOURS = 6;

/** `index` is the place of the project in the order they were added. */
export function ProjectBackground({ index }: { index: number }) {
  return (
    <div className={styles['background']} data-project-colour={index % COLOURS} aria-hidden="true">
      <Gunungan className={styles['main']} hasOrnament />
      <Gunungan className={styles['second']} />
    </div>
  );
}
