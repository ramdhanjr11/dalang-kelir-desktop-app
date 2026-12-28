import type { Schedule } from '../../../shared/schedule';
import type { Texts } from '../../i18n/en';
import type { Language } from '../../i18n/language';

export const EVERY_DAY = '0,1,2,3,4,5,6';
export const WEEKDAYS = '1,2,3,4,5';

const localeOf = (language: Language) => (language === 'en' ? 'en-GB' : language);

function nameDay(day: number, language: Language): string {
  // 4 January 2026 is a Sunday.
  return new Date(2026, 0, 4 + day).toLocaleDateString(localeOf(language), { weekday: 'long' });
}

export function describeDays(days: string, texts: Texts['schedule'], language: Language): string {
  if (days === EVERY_DAY) return texts.everyDay;
  if (days === WEEKDAYS) return texts.weekdays;
  const names = days.split(',').map((day) => nameDay(Number(day), language));
  return texts.every(names.join(', '));
}

export const formatMoment = (moment: string, language: Language): string =>
  new Date(moment).toLocaleString(localeOf(language), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

/** When a schedule starts its task, in one or two short sentences. */
export function describePlan(
  { plan, afterTitle = '', nextAt }: Schedule,
  texts: Texts['schedule'],
  language: Language,
): string {
  const moment = nextAt ? formatMoment(nextAt, language) : '';
  switch (plan.kind) {
    case 'once':
      return texts.at(moment);
    case 'after':
      return texts.after(afterTitle);
    case 'repeat': {
      const days = describeDays(plan.days.join(','), texts, language);
      return `${texts.repeats(days, plan.time)}. ${texts.next(moment)}`;
    }
  }
}
