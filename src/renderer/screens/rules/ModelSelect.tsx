import { modelNames } from '../../../shared/rules';
import { Select } from '../../components/Select';

interface ModelSelectProps {
  label: string;
  value: string;
  onChange: (model: string) => void;
}

export function ModelSelect({ label, value, onChange }: ModelSelectProps) {
  // A model that was chosen earlier stays visible, also when the app no longer offers it.
  const models = Object.entries({ [value]: value, ...modelNames });
  return (
    <Select
      label={label}
      value={value}
      options={models.map(([id, name]) => ({ value: id, text: name }))}
      onChange={onChange}
    />
  );
}
