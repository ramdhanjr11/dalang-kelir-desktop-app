import type { Language } from '../../i18n/language';

export const formatTime = (time: string, language: Language): string =>
  new Date(time).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' });
