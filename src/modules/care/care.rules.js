import { addDays, daysBetween } from '../../common/utils/dates.js';

// Pure functions: no database, no clock. Same rules as the Flutter app.
// Calendar days are 'YYYY-MM-DD' strings in Africa/Cairo.

const POT_FACTOR = { small: 0.75, medium: 1, large: 1.25 };
const CUPS = { small: 0.5, medium: 1, large: 2 };

// Days between waterings for one plant, as a whole number from 1 to 14.
export function intervalDays(plant, month) {
  let days = plant.wateringIntervalDays;
  if (plant.stage === 'flowering' || plant.stage === 'fruiting') days *= 0.75;
  days *= POT_FACTOR[plant.potSize] ?? 1;
  if (plant.placeKind === 'roof') days *= 0.75;
  if (month === 12 || month === 1 || month === 2) days *= 1.5;
  else if (month >= 6 && month <= 8) days *= 0.75;
  days += 0.5 * Math.min(plant.wetTaps ?? 0, 4); // "soil is still wet" taps make it longer
  return Math.min(14, Math.max(1, Math.round(days)));
}

// When is the next watering due, and why. Weather may be null (service down).
export function nextWatering(plant, today, month, weather) {
  if (!plant.lastWateredOn) {
    const first =
      plant.addedOn < today
        ? { due: today, reason: 'catch_up' }
        : { due: addDays(today, 1), reason: 'first_day' };
    // "Soil is still wet" must also work before the first watering.
    if (plant.noWaterBefore && first.due < plant.noWaterBefore) first.due = plant.noWaterBefore;
    return first;
  }

  let due = addDays(plant.lastWateredOn, intervalDays(plant, month));
  let reason = 'schedule';

  // Rain does not reach a covered balcony.
  const openSky = plant.placeKind !== 'balcony';
  if (weather && openSky && weather.rainMm >= 2 && due <= addDays(today, 1)) {
    return { due: addDays(today, 1), reason: 'rain' };
  }

  const hotFrom = month >= 5 && month <= 9 ? 38 : 30;
  if (weather && daysBetween(today, due) <= 1) {
    if (weather.maxC <= 15) {
      due = addDays(due, 1);
      reason = 'cold_day';
    } else if (weather.maxC >= hotFrom && due > today) {
      due = addDays(due, -1);
      reason = 'hot_day';
    }
  }

  // Missed days never pile up: one task, today.
  if (due < today) {
    reason = daysBetween(due, today) >= 2 ? 'catch_up' : 'schedule';
    due = today;
  }

  if (plant.noWaterBefore && due < plant.noWaterBefore) due = plant.noWaterBefore;

  // Watered today already: never due again today, whatever the weather says.
  if (plant.lastWateredOn === today && due <= today) due = addDays(today, 1);

  return { due, reason };
}

export const amountCups = (potSize) => CUPS[potSize] ?? 1;

export const bestTime = (month) => (month >= 5 && month <= 9 ? 'morning' : 'any');
