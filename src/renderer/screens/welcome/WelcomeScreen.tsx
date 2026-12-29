import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import { ArchivedProjects } from '../projects/ArchivedProjects';
import { ProjectForm } from './ProjectForm';
import styles from './WelcomeScreen.module.css';

interface WelcomeScreenProps {
  onCreated: (projectId: string) => void;
}

export function WelcomeScreen({ onCreated }: WelcomeScreenProps) {
  const texts = useTexts().project;
  return (
    <GlassPanel className={styles['panel']}>
      <h1>{texts.add}</h1>
      <p>{texts.help}</p>
      <ProjectForm onCreated={onCreated} />
      <ArchivedProjects />
    </GlassPanel>
  );
}
