import type { Priority } from '../../shared/board';
import { useTexts } from '../i18n/language';
import { Select } from './Select';

interface PrioritySelectProps {
  value: Priority;
  onChange: (priority: Priority) => void;
}

export function PrioritySelect({ value, onChange }: PrioritySelectProps) {
  const texts = useTexts().board;
  const options = (['high', 'medium', 'low'] as const).map((priority) => ({
    value: priority,
    text: texts.priorities[priority],
  }));
  return <Select label={texts.priority} options={options} value={value} onChange={onChange} />;
}
