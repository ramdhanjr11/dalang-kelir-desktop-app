import { modelNames } from '../../shared/rules';
import { Select } from './Select';

interface ModelSelectProps {
  label: string;
  value: string;
  onChange: (model: string) => void;
  isLabelHidden?: boolean;
}

export function ModelSelect({ value, ...rest }: ModelSelectProps) {
  // A model that was chosen earlier stays visible, also when the app no longer offers it.
  const models = Object.entries({ [value]: value, ...modelNames });
  return (
    <Select
      value={value}
      options={models.map(([id, name]) => ({ value: id, text: name }))}
      {...rest}
    />
  );
}
