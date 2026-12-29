import { useState } from 'react';
import type { AgentRule } from '../../../shared/rules';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './AgentRow.module.css';
import { ModelSelect } from '../../components/ModelSelect';
import { nameOfModel } from './name-of-model';
import { RuleRow } from './RuleRow';
import { UsdSelect } from './UsdSelect';

interface AgentRowProps {
  agent: AgentRule;
  onChange: (change: Partial<AgentRule>) => void;
  onRemove: (() => void) | undefined;
}

export function AgentRow({ agent, onChange, onRemove }: AgentRowProps) {
  const texts = useTexts().rules;
  const { name, model, limitUsd } = agent;
  const [role, setRole] = useState(agent.role);
  const limit = limitUsd === null ? texts.noLimit : `$${String(limitUsd)}`;
  const summary = [agent.role, nameOfModel(model), limit].filter(Boolean).join(', ');
  return (
    <RuleRow name={name} summary={summary}>
      <TextField
        label={texts.roleOf(name)}
        value={role}
        placeholder={texts.roleExample}
        maxLength={200}
        onChange={(event) => {
          setRole(event.target.value);
        }}
        onBlur={() => {
          if (role.trim() !== agent.role) onChange({ role });
        }}
      />
      <div className={styles['choices']}>
        <ModelSelect
          label={texts.modelOf(name)}
          value={model}
          onChange={(next) => {
            onChange({ model: next });
          }}
        />
        <UsdSelect
          label={texts.limitOf(name)}
          value={limitUsd}
          onChange={(next) => {
            onChange({ limitUsd: next });
          }}
        />
        {onRemove && (
          <Button variant="danger" onClick={onRemove}>
            {texts.remove(name)}
          </Button>
        )}
      </div>
    </RuleRow>
  );
}
