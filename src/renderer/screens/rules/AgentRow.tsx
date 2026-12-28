import { useState } from 'react';
import type { AgentRule } from '../../../shared/rules';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './AgentRow.module.css';
import { ModelSelect } from '../../components/ModelSelect';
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
  return (
    <div className={styles['row']}>
      <div className={styles['who']}>
        <h3>{name}</h3>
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
      </div>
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
    </div>
  );
}
