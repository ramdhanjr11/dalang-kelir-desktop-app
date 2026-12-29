import { useReport } from '../../app/use-note';
import { Button } from '../../components/Button';
import { ClaudeSignIn } from '../../components/ClaudeSignIn';
import { ModelSelect } from '../../components/ModelSelect';
import { useTexts } from '../../i18n/language';
import styles from './AgentRow.module.css';
import { nameOfModel } from './name-of-model';
import { RuleRow } from './RuleRow';
import panelStyles from './RulesScreen.module.css';

interface DalangRowProps {
  projectId: string;
  model: string;
  onChange: (model: string) => void;
}

export function DalangRow({ projectId, model, onChange }: DalangRowProps) {
  const texts = useTexts().rules;
  const report = useReport();
  const startNewSession = async () => {
    const result = await window.dalang.handOverChat({ projectId });
    report(result, ({ rules }) => rules.newSessionReady);
  };
  return (
    <RuleRow name={texts.dalang} summary={[texts.dalangRole, nameOfModel(model)].join(', ')}>
      <ModelSelect label={texts.modelOf(texts.dalang)} value={model} onChange={onChange} />
      <p className={panelStyles['soft']}>{texts.newSessionHelp}</p>
      <div className={styles['buttons']}>
        <ClaudeSignIn />
        <Button onClick={() => void startNewSession()}>{texts.newSession}</Button>
      </div>
    </RuleRow>
  );
}
