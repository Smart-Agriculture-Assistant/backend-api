import { env } from '../../config/env.js';
import { clock } from './clock.js';

// Calendar days are plain 'YYYY-MM-DD' strings in the app time zone (Africa/Cairo).
// They are never converted through a time zone again, so they cannot shift by a day.
const DAY_MS = 24 * 60 * 60 * 1000;

const dayFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: env.timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function dateInAppZone(date) {
  const parts = Object.fromEntries(dayFormat.formatToParts(date).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export const today = () => dateInAppZone(clock.now());

const toUtc = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export function addDays(day, amount) {
  return new Date(toUtc(day) + amount * DAY_MS).toISOString().slice(0, 10);
}

// Signed number of days from a to b (b - a).
export const daysBetween = (a, b) => Math.round((toUtc(b) - toUtc(a)) / DAY_MS);

export const monthOf = (day) => Number(day.slice(5, 7));

export function isValidDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return new Date(toUtc(value)).toISOString().slice(0, 10) === value;
}
