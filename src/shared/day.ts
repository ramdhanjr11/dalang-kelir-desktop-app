/** The date on this computer, such as 2026-12-31. Days in this form sort as text. */
export const dayOf = (time: string | Date): string => new Date(time).toLocaleDateString('sv');

/** Noon keeps the date right on days when the clock changes. */
export const startOf = (day: string): Date => new Date(`${day}T12:00:00`);

export function moveDay(day: string, by: 1 | -1): string {
  const date = startOf(day);
  date.setDate(date.getDate() + by);
  return dayOf(date);
}
