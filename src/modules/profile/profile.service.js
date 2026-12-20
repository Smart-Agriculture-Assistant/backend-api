import bcrypt from 'bcryptjs';
import { AppError } from '../../common/errors/AppError.js';
import { User } from '../auth/user.model.js';
import { RefreshToken } from '../auth/refreshToken.model.js';
import { toUserDto } from '../auth/user.dto.js';
import * as userPlantsService from '../userPlants/userPlants.service.js';
import * as placesService from '../places/places.service.js';

async function findUserOrThrow(userId, select = '') {
  const user = await User.findById(userId).select(select);
  if (!user) throw new AppError(401, 'unauthorized'); // account deleted, token still valid
  return user;
}

export async function getProfile(userId) {
  return toUserDto(await findUserOrThrow(userId));
}

// Only the fields in `changes` are touched. null clears governorate, city, lat and lng.
export async function updateProfile(userId, changes) {
  const set = {};
  for (const key of ['name', 'governorate', 'city', 'language', 'userType', 'lat', 'lng']) {
    if (changes[key] !== undefined) set[key] = changes[key];
  }
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: set },
    { returnDocument: 'after', runValidators: true },
  );
  if (!user) throw new AppError(401, 'unauthorized');
  return toUserDto(user);
}

// Where the user is, for the weather. Used by the care module.
export async function getLocation(userId) {
  const user = await User.findById(userId).select('lat lng city governorate');
  return {
    lat: user?.lat ?? undefined,
    lng: user?.lng ?? undefined,
    city: user?.city,
    governorate: user?.governorate,
  };
}

const toReminders = (user) => ({
  enabled: user.reminders?.enabled ?? true,
  time: user.reminders?.time ?? '08:30',
  water: user.reminders?.water ?? true,
  tasks: user.reminders?.tasks ?? true,
  seasonTips: user.reminders?.seasonTips ?? false,
});

export async function getReminders(userId) {
  return toReminders(await findUserOrThrow(userId, 'reminders'));
}

export async function setReminders(userId, reminders) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { reminders } },
    { returnDocument: 'after', runValidators: true },
  ).select('reminders');
  if (!user) throw new AppError(401, 'unauthorized');
  return toReminders(user);
}

export async function deleteAccount(userId, password) {
  const user = await findUserOrThrow(userId, '+passwordHash');
  if (user.passwordHash) {
    if (!password) throw AppError.validation([{ field: 'password', code: 'field_required' }]);
    if (!(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError(400, 'wrong_password');
    }
  }
  await userPlantsService.deleteAllForUser(userId); // also removes tasks and care logs
  await placesService.deleteAllForUser(userId);
  await RefreshToken.deleteMany({ user: userId });
  await User.deleteOne({ _id: userId });
}
