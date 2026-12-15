import bcrypt from 'bcryptjs';
import { AppError } from '../../common/errors/AppError.js';
// User and RefreshToken are core identity models, so this module reads them directly.
import { User } from '../auth/user.model.js';
import { RefreshToken } from '../auth/refreshToken.model.js';

const toProfile = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  governorate: user.governorate ?? null,
  language: user.language ?? null,
  createdAt: user.createdAt,
});

export async function getProfile(userId) {
  const user = await User.findById(userId);
  // A valid token for a deleted account is no longer authenticated.
  if (!user) throw new AppError(401, 'Authentication required');
  return toProfile(user);
}

export async function updateProfile(userId, updates) {
  const user = await User.findByIdAndUpdate(userId, updates, { new: true, runValidators: true });
  if (!user) throw new AppError(401, 'Authentication required');
  return toProfile(user);
}

export async function deleteAccount(userId, password) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError(401, 'Authentication required');
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(400, 'Password is incorrect');
  }
  await RefreshToken.deleteMany({ user: userId });
  await user.deleteOne();
  // TODO: when plants, care and growth exist, delete the user's data there too.
}
