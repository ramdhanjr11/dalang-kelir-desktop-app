import type { NoticeKind, NoticeSettings, NoticeTarget } from '../../../shared/notice';

export interface News {
  kind: NoticeKind;
  title: string;
  projectName: string;
  /** Missing for a schedule. */
  agent?: string | undefined;
  target: NoticeTarget;
}

export interface Notice {
  title: string;
  body: string;
  target: NoticeTarget;
}
export type ShowNotice = (notice: Notice, onClick: () => void) => void;

interface Texts {
  titles: Record<NoticeKind, (agent: string) => string>;
  several: (count: number) => string;
  counted: (count: number) => string;
}

// Windows shows these, so they cannot come from the page.
const texts: Record<NoticeSettings['language'], Texts> = {
  en: {
    titles: {
      waiting: (agent) => `${agent} needs you`,
      done: (agent) => `${agent} is done`,
      failed: (agent) => `${agent} could not go on`,
    },
    several: (count) => `${String(count)} things happened`,
    counted: (count) => `${String(count)} waiting for you`,
  },
  id: {
    titles: {
      waiting: (agent) => `${agent} butuh Anda`,
      done: (agent) => `${agent} sudah selesai`,
      failed: (agent) => `${agent} tidak bisa lanjut`,
    },
    several: (count) => `Ada ${String(count)} kabar baru`,
    counted: (count) => `${String(count)} menunggu Anda`,
  },
};

const TITLES_SHOWN = 3;

/** One notice for everything that happened at once. It never has a command or a key. */
export function writeNotice(news: readonly News[], language: NoticeSettings['language']): Notice {
  const { titles, several } = texts[language];
  const [first] = news;
  if (first && news.length === 1) {
    const { kind, agent = 'Dalang', title, projectName, target } = first;
    return { title: titles[kind](agent), body: `${title}\n${projectName}`, target };
  }
  const shown = news.slice(0, TITLES_SHOWN).map(({ title }) => title);
  const body = shown.join('\n') + (news.length > TITLES_SHOWN ? '\n…' : '');
  return { title: several(news.length), body, target: null };
}

export const describeCount = (count: number, language: NoticeSettings['language']) =>
  texts[language].counted(count);
