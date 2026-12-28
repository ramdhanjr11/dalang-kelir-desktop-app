import { createContext, use } from 'react';
import { en, type Texts } from './en';
import { id } from './id';

export type Language = 'en' | 'id';

const STORAGE_KEY = 'language';
const textsByLanguage: Record<Language, Texts> = { en, id };

interface LanguageValue {
  language: Language;
  setLanguage: (language: Language) => void;
}

export const LanguageContext = createContext<LanguageValue>({
  language: 'en',
  setLanguage: () => undefined,
});

export function readLanguage(): Language {
  return localStorage.getItem(STORAGE_KEY) === 'id' ? 'id' : 'en';
}

export function saveLanguage(language: Language): void {
  localStorage.setItem(STORAGE_KEY, language);
}

export function useLanguage(): LanguageValue {
  return use(LanguageContext);
}

export function useTexts(): Texts {
  return textsByLanguage[useLanguage().language];
}
