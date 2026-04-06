import { Translation } from '../i18n/translations';

function padDatePart(value: number): string {
  return value.toString().padStart(2, '0');
}

function getLocalDateParts(date: Date) {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

function normalizeToLocalMidday(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}

export function formatDate(date: Date): string {
  const { year, month, day } = getLocalDateParts(date);
  return `${year}-${padDatePart(month)}-${padDatePart(day)}`;
}

export function getTodayDate(): Date {
  return normalizeToLocalMidday(new Date());
}

export function getTodayDateString(): string {
  return formatDate(getTodayDate());
}

export function clampDateToToday(date: Date): Date {
  const normalized = normalizeToLocalMidday(date);
  const today = getTodayDate();
  return normalized.getTime() > today.getTime() ? today : normalized;
}

export function parseDate(dateString: string): Date {
  const [year, month, day] = dateString.split('-').map(Number);

  if (!year || !month || !day) {
    return new Date(dateString);
  }

  return new Date(year, month - 1, day, 12);
}

export function addDays(date: Date, days: number): Date {
  const result = normalizeToLocalMidday(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function getDaysDifference(start: Date, end: Date): number {
  const normalizedStart = normalizeToLocalMidday(start);
  const normalizedEnd = normalizeToLocalMidday(end);
  const diffTime = Math.abs(normalizedEnd.getTime() - normalizedStart.getTime());
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

export function generateDateRange(start: Date, end: Date): Date[] {
  const dates: Date[] = [];
  const current = normalizeToLocalMidday(start);
  const normalizedEnd = normalizeToLocalMidday(end);
  
  while (current <= normalizedEnd) {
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
