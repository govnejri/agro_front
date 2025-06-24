import { Translation } from '../i18n/translations';

export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function parseDate(dateString: string): Date {
  return new Date(dateString + 'T00:00:00.000Z');
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function getDaysDifference(start: Date, end: Date): number {
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function generateDateRange(start: Date, end: Date): Date[] {
  const dates: Date[] = [];
  const current = new Date(start);
  
  while (current <= end) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  
  return dates;
}

export function isDateInRange(date: Date, start: Date, end: Date): boolean {
  return date >= start && date <= end;
}

export function getRelativeDateString(date: Date, t?: Translation): string {
  const today = new Date();
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);
  
  if (formatDate(date) === formatDate(today)) return t?.common.today || 'Today';
  if (formatDate(date) === formatDate(tomorrow)) return t?.common.tomorrow || 'Tomorrow';
  if (formatDate(date) === formatDate(yesterday)) return t?.common.yesterday || 'Yesterday';
  
  const diffDays = getDaysDifference(today, date);
  if (diffDays <= 7) {
    const weekdays = t ? [
      t.common.sunday, t.common.monday, t.common.tuesday, t.common.wednesday,
      t.common.thursday, t.common.friday, t.common.saturday
    ] : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    return weekdays[date.getDay()];
  }
  
  const months = t ? [
    t.common.january, t.common.february, t.common.march, t.common.april,
    t.common.may, t.common.june, t.common.july, t.common.august,
    t.common.september, t.common.october, t.common.november, t.common.december
  ] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  return `${months[date.getMonth()]} ${date.getDate()}`;
}