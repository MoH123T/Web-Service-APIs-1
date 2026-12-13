// Builds calendar dates in the user's local time zone.
const formats = Object.fromEntries(['ar', 'en'].map((language) => {
  const locale = language === 'ar' ? 'ar-PS' : 'en';
  const dateFormat = (options) => new Intl.DateTimeFormat(locale, { calendar: 'gregory', ...options });
  return [language, {
    monthDay: dateFormat({ month: 'short', day: 'numeric' }),
    weekday: dateFormat({ weekday: 'long' }),
    weekRange: dateFormat({ month: 'short', day: 'numeric', year: 'numeric' }),
    shortWeekday: dateFormat({ weekday: 'short' }),
    monthYear: dateFormat({ month: 'long', year: 'numeric' }),
    number: new Intl.NumberFormat(locale),
  }];
}));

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

export function formatDay(key, language = 'en') {
  return formats[language].monthDay.format(localDate(key));
}

export function dayName(key, language = 'en') {
  return formats[language].weekday.format(localDate(key));
}

export function formatWeek(days, language = 'en') {
  return formats[language].weekRange.formatRange(localDate(days[0]), localDate(days[days.length - 1]));
}

export function shiftMonth(key, months) {
  const date = localDate(key);
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  return dateKey(date);
}

export function monthDays(key) {
  const first = shiftMonth(key, 0);
  const next = shiftMonth(first, 1);
  const start = weekDays(first)[0];
  const end = weekDays(shiftDay(next, -1))[6];
  const days = [];
  for (let date = start; date <= end; date = shiftDay(date, 1)) {
    days.push({ date, inMonth: date >= first && date < next });
  }
  return days;
}

export function shortDayName(key, language = 'en') {
  return formats[language].shortWeekday.format(localDate(key));
}

export function formatMonth(key, language = 'en') {
  return formats[language].monthYear.format(localDate(key));
}

export function formatNumber(value, language) {
  return formats[language].number.format(value);
}
