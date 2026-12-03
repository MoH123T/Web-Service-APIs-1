// Builds calendar dates in the user's local time zone.
const monthDay = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' });
const weekRange = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

export function dateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return [date.getFullYear(), month, day].join('-');
}

// Local noon keeps date-only values on their original calendar day.
function localDate(key) {
  return new Date(key + 'T12:00:00');
}

export function canPlanOn(key, today = dateKey()) {
  return typeof key === 'string' && key >= today && dateKey(localDate(key)) === key;
}

export function shiftDay(key, days) {
  const date = localDate(key);
  date.setDate(date.getDate() + days);
  return dateKey(date);
}

export function weekDays(key) {
  const daysSinceMonday = (localDate(key).getDay() + 6) % 7;
  const monday = shiftDay(key, -daysSinceMonday);
  return Array.from({ length: 7 }, (_, index) => shiftDay(monday, index));
}

export function formatDay(key) {
  return monthDay.format(localDate(key));
}

export function dayName(key) {
  return weekday.format(localDate(key));
}

export function formatWeek(days) {
  return weekRange.formatRange(localDate(days[0]), localDate(days[days.length - 1]));
}
