import { Select } from '../../components/Select';
import { useTexts } from '../../i18n/language';

const amounts = [1, 2, 5, 10, 20, 50];
const NONE = 'none';

interface UsdSelectProps {
  label: string;
  /** Null means no limit. */
  value: number | null;
  onChange: (value: number | null) => void;
}

export function UsdSelect({ label, value, onChange }: UsdSelectProps) {
  const texts = useTexts().rules;
  const options = amounts.map((amount) => ({ value: String(amount), text: `$${String(amount)}` }));
  return (
    <Select
      label={label}
      value={value === null ? NONE : String(value)}
      options={[...options, { value: NONE, text: texts.noLimit }]}
      onChange={(chosen) => {
        onChange(chosen === NONE ? null : Number(chosen));
      }}
    />
  );
}
