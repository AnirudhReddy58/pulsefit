import { format, addDays, isToday as isTodayFns, isYesterday, parseISO } from 'date-fns';

export const DATE_FMT = 'yyyy-MM-dd';

export function todayStr(): string {
  return format(new Date(), DATE_FMT);
}

export function toDateStr(date: Date): string {
  return format(date, DATE_FMT);
}

export function shiftDate(dateStr: string, days: number): string {
  return format(addDays(parseISO(dateStr), days), DATE_FMT);
}

export function friendlyDateLabel(dateStr: string): string {
  const d = parseISO(dateStr);
  if (isTodayFns(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'EEE, MMM d');
}

export function isFutureDate(dateStr: string): boolean {
  return dateStr > todayStr();
}
