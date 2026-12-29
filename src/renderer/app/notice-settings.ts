import { useEffect } from 'react';
import { noticeChoiceSchema, type NoticeChoice, type NoticeTarget } from '../../shared/notice';
import { useLanguage } from '../i18n/language';

const STORAGE_KEY = 'notices';
const everything: NoticeChoice = { waiting: true, done: true, failed: true };

/** Each computer has its own choice. */
export function readNoticeChoice(): NoticeChoice {
  try {
    return noticeChoiceSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? ''));
  } catch {
    return everything;
  }
}

export function saveNoticeChoice(choice: NoticeChoice): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
}

/** Tells the main process what Windows may show, and follows a click on it. */
export function useNotices(onOpen: (target: NoticeTarget) => void): void {
  const { language } = useLanguage();
  useEffect(() => {
    void window.dalang.setNotices({ language, kinds: readNoticeChoice() });
  }, [language]);
  useEffect(() => window.dalang.onOpen(onOpen), [onOpen]);
}
