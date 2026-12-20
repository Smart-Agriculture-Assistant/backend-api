import { AppError } from '../../common/errors/AppError.js';
import { isObjectId } from '../../common/utils/objectId.js';
import { Place } from './place.model.js';

export const toPlaceDto = (place) => ({ id: place.id, kind: place.kind });

export async function list(userId) {
  const places = await Place.find({ user: userId }).sort({ createdAt: 1, _id: 1 });
  return places.map(toPlaceDto);
}

export async function create(userId, { kind }) {
  return toPlaceDto(await Place.create({ user: userId, kind }));
}

// Another user's place is a 404, same as one that does not exist.
export async function findOwnedOrThrow(userId, placeId) {
  const place = isObjectId(placeId) ? await Place.findOne({ _id: placeId, user: userId }) : null;
  if (!place) throw new AppError(404, 'place_not_found');
  return place;
}

// { placeId: 'balcony' } for a list of ids.
export async function kindsByIds(ids) {
  const places = await Place.find({ _id: { $in: ids } }).select('kind');
  return new Map(places.map((p) => [p.id, p.kind]));
}

export const deleteAllForUser = (userId) => Place.deleteMany({ user: userId });
