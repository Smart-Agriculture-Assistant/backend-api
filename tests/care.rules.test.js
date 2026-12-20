import { describe, expect, test } from '@jest/globals';
import {
  amountCups,
  bestTime,
  intervalDays,
  nextWatering,
} from '../src/modules/care/care.rules.js';

// Catalog numbers from the plants-care brief.
const CATALOG = { basil: 2, mint: 2, tomato: 2, pepper: 3 };

const plant = (code, extra = {}) => ({
  wateringIntervalDays: CATALOG[code],
  potSize: 'medium',
  stage: 'growing',
  placeKind: 'balcony',
  addedOn: '2026-10-01',
  lastWateredOn: null,
  noWaterBefore: null,
  wetTaps: 0,
  ...extra,
});

const month = (day) => Number(day.slice(5, 7));

// The 11 cases from the Flutter team's file (backend-plants-care.md, "Test cases").
const CASES = [
  [
    1,
    plant('basil', { lastWateredOn: '2026-12-17' }),
    '2026-12-20',
    { maxC: 20, rainMm: 0 },
    3,
    '2026-12-20',
    'schedule',
  ],
  [
    2,
    plant('basil', { lastWateredOn: '2026-12-19' }),
    '2026-12-20',
    { maxC: 20, rainMm: 0 },
    3,
    '2026-12-22',
    'schedule',
  ],
  [3, plant('basil', { addedOn: '2026-12-20' }), '2026-12-20', null, 3, '2026-12-21', 'first_day'],
  [4, plant('basil', { addedOn: '2026-12-18' }), '2026-12-20', null, 3, '2026-12-20', 'catch_up'],
  [
    5,
    plant('basil', { lastWateredOn: '2026-12-17' }),
    '2026-12-20',
    { maxC: 14, rainMm: 0 },
    3,
    '2026-12-21',
    'cold_day',
  ],
  [
    6,
    plant('basil', { lastWateredOn: '2026-12-18' }),
    '2026-12-20',
    { maxC: 31, rainMm: 0 },
    3,
    '2026-12-20',
    'hot_day',
  ],
  [
    7,
    plant('tomato', {
      potSize: 'large',
      stage: 'fruiting',
      placeKind: 'roof',
      lastWateredOn: '2026-12-18',
    }),
    '2026-12-20',
    { maxC: 20, rainMm: 5 },
    2,
    '2026-12-21',
    'rain',
  ],
  [
    8,
    plant('basil', { lastWateredOn: '2026-12-17' }),
    '2026-12-20',
    { maxC: 20, rainMm: 5 },
    3,
    '2026-12-20',
    'schedule',
  ],
  [
    9,
    plant('pepper', { lastWateredOn: '2026-12-10' }),
    '2026-12-20',
    null,
    5,
    '2026-12-20',
    'catch_up',
  ],
  [
    10,
    plant('mint', { potSize: 'small', lastWateredOn: '2026-07-09' }),
    '2026-07-10',
    { maxC: 34, rainMm: 0 },
    1,
    '2026-07-10',
    'schedule',
  ],
  [
    11,
    plant('basil', { lastWateredOn: '2026-12-17', wetTaps: 1, noWaterBefore: '2026-12-21' }),
    '2026-12-20',
    null,
    4,
    '2026-12-21',
    'schedule',
  ],
];

describe('watering rules: the 11 cases from the front-end brief', () => {
  test.each(CASES)('case %i', (_n, p, today, weather, interval, due, reason) => {
    expect(intervalDays(p, month(today))).toBe(interval);
    expect(nextWatering(p, today, month(today), weather)).toEqual({ due, reason });
  });
});

describe('watering rules: extra guarantees', () => {
  test('interval is always between 1 and 14 days', () => {
    expect(intervalDays(plant('basil', { wetTaps: 4 }), 12)).toBeLessThanOrEqual(14);
    expect(intervalDays(plant('mint', { potSize: 'small', placeKind: 'roof' }), 7)).toBe(1);
  });

  test('at most 4 wet-soil taps count', () => {
    expect(intervalDays(plant('basil', { wetTaps: 4 }), 3)).toBe(
      intervalDays(plant('basil', { wetTaps: 9 }), 3),
    );
  });

  test('a plant watered today is not due again today, even on a hot day', () => {
    const watered = plant('mint', { potSize: 'small', lastWateredOn: '2026-07-10' }); // interval 1
    const result = nextWatering(watered, '2026-07-10', 7, { maxC: 45, rainMm: 0 });
    expect(result.due).toBe('2026-07-11');
  });

  test('missed days never pile up: one task, today', () => {
    const late = plant('basil', { lastWateredOn: '2026-11-01' });
    expect(nextWatering(late, '2026-12-20', 12, null)).toEqual({
      due: '2026-12-20',
      reason: 'catch_up',
    });
  });

  test('rain does not count for a covered balcony', () => {
    const p = plant('basil', { lastWateredOn: '2026-12-17' });
    expect(nextWatering(p, '2026-12-20', 12, { maxC: 20, rainMm: 9 }).reason).toBe('schedule');
  });

  test('amount of water and best time', () => {
    expect([amountCups('small'), amountCups('medium'), amountCups('large')]).toEqual([0.5, 1, 2]);
    expect(bestTime(4)).toBe('any');
    expect(bestTime(5)).toBe('morning');
    expect(bestTime(9)).toBe('morning');
    expect(bestTime(10)).toBe('any');
  });
});

describe('watering rules: soil is wet before the first watering', () => {
  test('a never-watered plant waits until noWaterBefore', () => {
    const p = plant('basil', { addedOn: '2026-12-18', noWaterBefore: '2026-12-21' });
    expect(nextWatering(p, '2026-12-20', 12, null).due).toBe('2026-12-21');
    expect(nextWatering(p, '2026-12-21', 12, null).due).toBe('2026-12-21');
  });
});
