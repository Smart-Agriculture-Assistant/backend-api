import { AppError } from '../../common/errors/AppError.js';
import { localized } from '../../common/i18n/index.js';
import { isObjectId } from '../../common/utils/objectId.js';
import { today } from '../../common/utils/dates.js';
import * as plantsService from '../plants/plants.service.js';
import * as placesService from '../places/places.service.js';
import { UserPlant } from './userPlant.model.js';

// Other modules (care) register cleanup here, so deleting a plant also deletes its tasks and
// logs without this module importing them.
const removalHooks = [];
export const onPlantsRemoved = (hook) => removalHooks.push(hook);
const runRemovalHooks = async (userId, plantIds) => {
  if (plantIds.length === 0) return;
  for (const hook of removalHooks) await hook(userId, plantIds);
};

export function toUserPlantDto(doc, catalogPlant, lang) {
  return {
    id: doc.id,
    plant: {
      id: String(catalogPlant?._id ?? doc.plant),
      code: catalogPlant?.code ?? null,
      name: localized(catalogPlant?.names, lang),
    },
    placeId: String(doc.place),
    nickname: doc.nickname ?? null,
    potSize: doc.potSize,
    startedAs: doc.startedAs,
    stage: doc.stage,
    plantingDate: doc.plantingDate,
    addedOn: doc.addedOn,
    lastWateredOn: doc.lastWateredOn ?? null,
    photoUrl: doc.photoUrl ?? null,
  };
}

async function findOwnedOrThrow(userId, id) {
  const doc = isObjectId(id)
    ? await UserPlant.findOne({ _id: id, user: userId }).populate('plant')
    : null;
  if (!doc) throw new AppError(404, 'user_plant_not_found');
  return doc;
}

export async function create(userId, input, lang) {
  const catalogPlant = await plantsService.findActiveOrThrow(input.plantId);
  const place = await placesService.findOwnedOrThrow(userId, input.placeId);
  const doc = await UserPlant.create({
    user: userId,
    plant: catalogPlant.id,
    place: place.id,
    nickname: input.nickname ?? null,
    potSize: input.potSize,
    startedAs: input.startedAs,
    stage: input.startedAs === 'grown' ? 'growing' : 'seedling',
    plantingDate: input.plantingDate ?? today(),
    addedOn: today(),
  });
  return toUserPlantDto(doc, catalogPlant, lang);
}

export async function list(userId, { page, limit, skip }, lang) {
  const [docs, total] = await Promise.all([
    UserPlant.find({ user: userId })
      .sort({ createdAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .populate('plant'),
    UserPlant.countDocuments({ user: userId }),
  ]);
  return { items: docs.map((d) => toUserPlantDto(d, d.plant, lang)), page, limit, total };
}

export async function get(userId, id, lang) {
  const doc = await findOwnedOrThrow(userId, id);
  return toUserPlantDto(doc, doc.plant, lang);
}

export async function update(userId, id, changes, lang) {
  await findOwnedOrThrow(userId, id);
  const set = {};
  for (const key of ['nickname', 'potSize', 'stage', 'plantingDate']) {
    if (changes[key] !== undefined) set[key] = changes[key];
  }
  if (changes.placeId !== undefined) {
    set.place = (await placesService.findOwnedOrThrow(userId, changes.placeId)).id;
  }
  const doc = await UserPlant.findOneAndUpdate(
    { _id: id, user: userId },
    { $set: set },
    { returnDocument: 'after', runValidators: true },
  ).populate('plant');
  return toUserPlantDto(doc, doc.plant, lang);
}

export async function remove(userId, id) {
  await findOwnedOrThrow(userId, id);
  await UserPlant.deleteOne({ _id: id, user: userId });
  await runRemovalHooks(userId, [id]);
}

export async function deleteAllForUser(userId) {
  const ids = (await UserPlant.find({ user: userId }).select('_id')).map((p) => p.id);
  await UserPlant.deleteMany({ user: userId });
  await runRemovalHooks(userId, ids);
}

// ---------- used by the care module ----------

function toCareState(doc, placeKinds) {
  return {
    id: doc.id,
    placeId: String(doc.place),
    placeKind: placeKinds.get(String(doc.place)) ?? null,
    potSize: doc.potSize,
    stage: doc.stage,
    addedOn: doc.addedOn,
    lastWateredOn: doc.lastWateredOn ?? null,
    noWaterBefore: doc.noWaterBefore ?? null,
    wetTaps: doc.wetTaps ?? 0,
    wateringIntervalDays: doc.plant?.wateringIntervalDays ?? 3,
  };
}

// All plants of the user, oldest first (the same order as GET /user-plants).
export async function listForCare(userId) {
  const docs = await UserPlant.find({ user: userId })
    .sort({ createdAt: 1, _id: 1 })
    .populate('plant');
  const placeKinds = await placesService.kindsByIds([...new Set(docs.map((d) => String(d.place)))]);
  return docs.map((d) => toCareState(d, placeKinds));
}

export async function getForCare(userId, id) {
  const doc = isObjectId(String(id))
    ? await UserPlant.findOne({ _id: id, user: userId }).populate('plant')
    : null;
  if (!doc) return null;
  const placeKinds = await placesService.kindsByIds([String(doc.place)]);
  return toCareState(doc, placeKinds);
}

// Sets lastWateredOn = day. Returns the values before the change, or null if the plant was
// already watered that day (so a double tap changes nothing). One atomic update.
export async function markWatered(userId, id, day) {
  const before = await UserPlant.findOneAndUpdate(
    { _id: id, user: userId, lastWateredOn: { $ne: day } },
    { $set: { lastWateredOn: day, noWaterBefore: null } },
  );
  return before
    ? { lastWateredOn: before.lastWateredOn ?? null, noWaterBefore: before.noWaterBefore ?? null }
    : null;
}

export async function restoreWatering(userId, id, { lastWateredOn, noWaterBefore }) {
  await UserPlant.updateOne(
    { _id: id, user: userId },
    { $set: { lastWateredOn: lastWateredOn ?? null, noWaterBefore: noWaterBefore ?? null } },
  );
}

// "The soil is still wet": wait until tomorrow and remember it (at most 4 times).
// Repeating it on the same day changes nothing.
export async function registerWetSoil(userId, id, tomorrow) {
  const base = { _id: id, user: userId, noWaterBefore: { $ne: tomorrow } };
  await UserPlant.updateOne(
    { ...base, wetTaps: { $lt: 4 } },
    { $set: { noWaterBefore: tomorrow }, $inc: { wetTaps: 1 } },
  );
  await UserPlant.updateOne(
    { ...base, wetTaps: { $gte: 4 } },
    { $set: { noWaterBefore: tomorrow } },
  );
}
