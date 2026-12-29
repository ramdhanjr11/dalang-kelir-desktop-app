import { useCallback } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { useReport } from '../../app/use-note';
import { Button } from '../../components/Button';
import { ModelSelect } from '../../components/ModelSelect';
import { useTexts } from '../../i18n/language';
import { AccountDialog } from './AccountDialog';
import styles from './Composer.module.css';
import { useOpenTerminal } from './use-open-terminal';

interface ChatOptionsProps {
  projectId: string;
  contextPercent: number | undefined;
  /** True while the user changes the account. */
  isSwitching: boolean;
  onSwitch: (isSwitching: boolean) => void;
}

/** Which model and account answer, and how much Dalang still remembers. */
export function ChatOptions(props: ChatOptionsProps) {
  const { projectId, contextPercent, isSwitching, onSwitch } = props;
  const texts = useTexts();
  const report = useReport();
  const openTerminal = useOpenTerminal(projectId);
  const load = useCallback(() => window.dalang.getRules({ projectId }), [projectId]);
  const { state } = useLoaded(load);
  const rules = state.status === 'ready' ? state.value.rules : undefined;

  const chooseModel = async (dalangModel: string) => {
    if (!rules) return;
    const result = await window.dalang.setRules({ projectId, rules: { ...rules, dalangModel } });
    report(result);
  };

  return (
    <>
      {rules && (
        <ModelSelect
          isLabelHidden
          label={texts.rules.modelOf(texts.rules.dalang)}
          value={rules.dalangModel}
          onChange={(model) => void chooseModel(model)}
        />
      )}
      <Button
        onClick={() => {
          onSwitch(true);
        }}
      >
        {texts.chat.account}
      </Button>
      <Button onClick={() => void openTerminal()}>{texts.chat.terminal.open}</Button>
      {contextPercent !== undefined && (
        <p className={styles['context']}>{texts.chat.context(contextPercent)}</p>
      )}
      {isSwitching && (
        <AccountDialog
          projectId={projectId}
          onClose={() => {
            onSwitch(false);
          }}
        />
      )}
    </>
  );
}
