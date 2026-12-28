import { useCallback, useState } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { ModelSelect } from '../../components/ModelSelect';
import { useTexts } from '../../i18n/language';
import { AccountDialog } from './AccountDialog';
import styles from './Composer.module.css';

interface ChatOptionsProps {
  projectId: string;
  contextPercent: number | undefined;
}

/** Which model and account answer, and how much Dalang still remembers. */
export function ChatOptions({ projectId, contextPercent }: ChatOptionsProps) {
  const texts = useTexts();
  const showNote = useNote();
  const [isSwitching, setIsSwitching] = useState(false);
  const load = useCallback(() => window.dalang.getRules({ projectId }), [projectId]);
  const { state } = useLoaded(load);
  const rules = state.status === 'ready' ? state.value.rules : undefined;

  const chooseModel = async (dalangModel: string) => {
    if (!rules) return;
    const result = await window.dalang.setRules({ projectId, rules: { ...rules, dalangModel } });
    if (!result.ok) showNote(({ refusals }) => refusals[result.reason]);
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
          setIsSwitching(true);
        }}
      >
        {texts.chat.account}
      </Button>
      {contextPercent !== undefined && (
        <p className={styles['context']}>{texts.chat.context(contextPercent)}</p>
      )}
      {isSwitching && (
        <AccountDialog
          projectId={projectId}
          onClose={() => {
            setIsSwitching(false);
          }}
        />
      )}
    </>
  );
}
