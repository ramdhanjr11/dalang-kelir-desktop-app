import { Segmented } from '../components/Segmented';
import { useLanguage, useTexts, type Language } from './language';

const options: { value: Language; text: string; fullName: string }[] = [
  { value: 'en', text: 'EN', fullName: 'English' },
  { value: 'id', text: 'ID', fullName: 'Bahasa Indonesia' },
];

export function LanguageSwitch() {
  const texts = useTexts();
  const { language, setLanguage } = useLanguage();
  return (
    <Segmented label={texts.language} options={options} value={language} onChange={setLanguage} />
  );
}
