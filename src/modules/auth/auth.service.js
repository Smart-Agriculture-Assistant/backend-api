import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../common/errors/AppError.js';
import { User } from './user.model.js';
import { RefreshToken } from './refreshToken.model.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, profile: user.profile });

function signAccessToken(userId) {
  return jwt.sign({}, env.jwt.accessSecret, {
    subject: String(userId),
    expiresIn: env.jwt.accessTtl,
  });
}

async function issueTokens(user) {
  const refreshToken = crypto.randomBytes(48).toString('hex');
  await RefreshToken.create({
    user: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.jwt.refreshTtlDays * DAY_MS),
  });
  return { accessToken: signAccessToken(user.id), refreshToken };
}

export async function register({ name, email, password, profile }) {
  if (await User.exists({ email })) throw new AppError(409, 'Email already registered');
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, profile });
  return { user: publicUser(user), ...(await issueTokens(user)) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new AppError(401, 'Invalid email or password');
  return { user: publicUser(user), ...(await issueTokens(user)) };
}

// Rotation: each refresh token works once and is replaced by a new one.
export async function refresh(token) {
  const record = await RefreshToken.findOne({ tokenHash: hashToken(token) });
  if (!record || record.revokedAt || record.expiresAt < new Date()) {
    throw new AppError(401, 'Invalid refresh token');
  }
  const user = await User.findById(record.user);
  if (!user) throw new AppError(401, 'Invalid refresh token');
  record.revokedAt = new Date();
  await record.save();
  return issueTokens(user);
}

export async function logout(token) {
  await RefreshToken.updateOne(
    { tokenHash: hashToken(token), revokedAt: null },
    { revokedAt: new Date() },
  );
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError(401, 'Authentication required');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'Current password is incorrect');
  }
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  // Sign the user out everywhere else.
  await RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });
}
