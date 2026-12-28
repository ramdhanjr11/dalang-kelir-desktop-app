import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import { ProjectForm } from './ProjectForm';
import styles from './WelcomeScreen.module.css';

export function WelcomeScreen() {
  const texts = useTexts().project;
  return (
    <GlassPanel className={styles['panel']}>
      <h1>{texts.add}</h1>
      <p>{texts.help}</p>
      <ProjectForm />
    </GlassPanel>
  );
}
