import { Plant } from './plant.model.js';

// The four plants the app has drawings for. Tell the Flutter team before adding a fifth.
export const CATALOG_SEED = [
  {
    code: 'basil',
    names: { ar: 'ريحان', en: 'Basil' },
    difficulty: 'easy',
    wateringIntervalDays: 2,
    sunHoursMin: 6,
    harvestDays: 45,
    bestMonths: [3, 4, 5, 6, 7],
    minPotSize: 'small',
  },
  {
    code: 'mint',
    names: { ar: 'نعناع', en: 'Mint' },
    difficulty: 'easy',
    wateringIntervalDays: 2,
    sunHoursMin: 3,
    harvestDays: 60,
    bestMonths: [2, 3, 4, 5, 9, 10, 11, 12],
    minPotSize: 'small',
  },
  {
    code: 'tomato',
    names: { ar: 'طماطم', en: 'Tomato' },
    difficulty: 'medium',
    wateringIntervalDays: 2,
    sunHoursMin: 6,
    harvestDays: 90,
    bestMonths: [1, 2, 3, 8, 9],
    minPotSize: 'large',
  },
  {
    code: 'pepper',
    names: { ar: 'فلفل', en: 'Pepper' },
    difficulty: 'medium',
    wateringIntervalDays: 3,
    sunHoursMin: 6,
    harvestDays: 100,
    bestMonths: [2, 3, 4, 7, 8],
    minPotSize: 'medium',
  },
];

// Adds missing plants only. It never overwrites a row, so corrections made in the
// database by the data team survive restarts.
export async function seedCatalog() {
  const result = await Plant.bulkWrite(
    CATALOG_SEED.map((plant) => ({
      updateOne: { filter: { code: plant.code }, update: { $setOnInsert: plant }, upsert: true },
    })),
  );
  return result.upsertedCount;
}
