import { useLoaded } from '../../app/use-loaded';
import { useReport } from '../../app/use-note';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './ProjectPicker.module.css';

const load = () => window.dalang.listArchived();

export function useArchived() {
  const { state } = useLoaded(load);
  return state.status === 'ready' ? state.value : [];
}

/** Projects that were put away. Their history and files are still there. */
export function ArchivedProjects() {
  const texts = useTexts().project;
  const report = useReport();
  const archived = useArchived();
  if (archived.length === 0) return null;
  const bringBack = async (projectId: string, name: string) => {
    report(await window.dalang.bringBackProject({ projectId }), ({ project }) =>
      project.broughtBack(name),
    );
  };
  return (
    <section aria-label={texts.archived}>
      <h3 className={styles['group']}>{texts.archived}</h3>
      {archived.map(({ id, name }) => (
        <div key={id} className={styles['row']}>
          <span className={styles['away']}>{name}</span>
          <Button aria-label={texts.bringBackName(name)} onClick={() => void bringBack(id, name)}>
            {texts.bringBack}
          </Button>
        </div>
      ))}
    </section>
  );
}
