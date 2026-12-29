import { startOf } from '../../../shared/day';
import type { Language } from '../../i18n/language';

export const formatDay = (day: string, language: Language): string =>
  startOf(day).toLocaleDateString(language === 'en' ? 'en-GB' : language, {
    day: 'numeric',
    month: 'short',
  });
