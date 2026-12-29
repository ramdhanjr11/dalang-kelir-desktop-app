import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { ClaudeSignIn } from '../../components/ClaudeSignIn';
import { ModelSelect } from '../../components/ModelSelect';
import { useTexts } from '../../i18n/language';
import styles from './AgentRow.module.css';
import panelStyles from './RulesScreen.module.css';

interface DalangRowProps {
  projectId: string;
  model: string;
  onChange: (model: string) => void;
}

export function DalangRow({ projectId, model, onChange }: DalangRowProps) {
  const texts = useTexts().rules;
  const showNote = useNote();
  const startNewSession = async () => {
    const result = await window.dalang.handOverChat({ projectId });
    showNote(({ refusals, rules }) =>
      result.ok ? rules.newSessionReady : refusals[result.reason],
    );
  };
  return (
    <div className={styles['row']}>
      <div className={styles['who']}>
        <h3>{texts.dalang}</h3>
        <p className={panelStyles['soft']}>{texts.dalangRole}</p>
      </div>
      <ModelSelect label={texts.modelOf(texts.dalang)} value={model} onChange={onChange} />
      <p className={panelStyles['soft']}>{texts.newSessionHelp}</p>
      <ClaudeSignIn />
      <Button className={styles['add']} onClick={() => void startNewSession()}>
        {texts.newSession}
      </Button>
    </div>
  );
}
