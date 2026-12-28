import { agentNames, createAgentRule, type AgentRule, type Rules } from '../../../shared/rules';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import { AgentRow } from './AgentRow';
import rowStyles from './AgentRow.module.css';
import { DalangRow } from './DalangRow';
import styles from './RulesScreen.module.css';

interface AgentsPanelProps {
  projectId: string;
  rules: Rules;
  onChange: (part: Partial<Rules>) => void;
}

export function AgentsPanel({ projectId, rules, onChange }: AgentsPanelProps) {
  const texts = useTexts().rules;
  const { agents, dalangModel } = rules;
  const nextName = agentNames.find((name) => !agents.some((agent) => agent.name === name));

  const replace = (name: string, change: Partial<AgentRule>) => {
    onChange({
      agents: agents.map((agent) => (agent.name === name ? { ...agent, ...change } : agent)),
    });
  };
  return (
    <GlassPanel className={styles['panel']}>
      <h2>{texts.agents}</h2>
      <DalangRow
        projectId={projectId}
        model={dalangModel}
        onChange={(model) => {
          onChange({ dalangModel: model });
        }}
      />
      {agents.map((agent) => (
        <AgentRow
          key={agent.name}
          agent={agent}
          onChange={(change) => {
            replace(agent.name, change);
          }}
          // One agent must stay, or nothing could be done.
          onRemove={
            agents.length > 1
              ? () => {
                  onChange({ agents: agents.filter(({ name }) => name !== agent.name) });
                }
              : undefined
          }
        />
      ))}
      {nextName && (
        <Button
          className={rowStyles['add']}
          onClick={() => {
            onChange({ agents: [...agents, createAgentRule(nextName)] });
          }}
        >
          {texts.add}
        </Button>
      )}
    </GlassPanel>
  );
}
