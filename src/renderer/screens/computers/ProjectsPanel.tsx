import type { ProjectSummary } from '../../../shared/project';
import { Card } from '../../components/Card';
import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import styles from './ComputersScreen.module.css';
import { MoveButton } from './MoveButton';

/** Where the agents of every project run, and the way to move one. */
export function ProjectsPanel({ projects }: { projects: ProjectSummary[] }) {
  const { move: texts, computers } = useTexts();
  if (projects.length === 0) return null;
  const describe = ({ elsewhere }: ProjectSummary) => {
    if (!elsewhere) return computers.thisOne;
    return elsewhere.isReleased ? texts.nowhere : elsewhere.computer;
  };
  return (
    <GlassPanel className={styles['panel']}>
      <h2 className={styles['name']}>{texts.where}</h2>
      <ul className={styles['list']}>
        {projects.map((project) => (
          <li key={project.id}>
            <Card className={styles['computer']}>
              <div>
                <h3>{project.name}</h3>
                <p>{describe(project)}</p>
              </div>
              <MoveButton project={project} elsewhere={project.elsewhere} />
            </Card>
          </li>
        ))}
      </ul>
    </GlassPanel>
  );
}
