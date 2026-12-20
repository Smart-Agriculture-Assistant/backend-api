import { AppError } from '../../common/errors/AppError.js';
import { localized } from '../../common/i18n/index.js';
import { isObjectId } from '../../common/utils/objectId.js';
import { Plant } from './plant.model.js';

export function toPlantDto(plant, lang) {
  return {
    id: plant.id,
    code: plant.code,
    name: localized(plant.names, lang),
    difficulty: plant.difficulty,
    wateringIntervalDays: plant.wateringIntervalDays,
    sunHoursMin: plant.sunHoursMin,
    harvestDays: plant.harvestDays,
    bestMonths: plant.bestMonths,
    minPotSize: plant.minPotSize,
  };
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function list({ page, limit, skip, difficulty, search, lang }) {
  const filter = { isActive: true };
  if (difficulty) filter.difficulty = difficulty;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ code: pattern }, { 'names.ar': pattern }, { 'names.en': pattern }];
  }
  const [plants, total] = await Promise.all([
    Plant.find(filter).sort({ code: 1 }).skip(skip).limit(limit),
    Plant.countDocuments(filter),
  ]);
  return { items: plants.map((p) => toPlantDto(p, lang)), page, limit, total };
}

export async function findActiveOrThrow(plantId) {
  const plant = isObjectId(plantId) ? await Plant.findOne({ _id: plantId, isActive: true }) : null;
  if (!plant) throw new AppError(404, 'plant_not_found');
  return plant;
}

export const getById = async (plantId, lang) => toPlantDto(await findActiveOrThrow(plantId), lang);
