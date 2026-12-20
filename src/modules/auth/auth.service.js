import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../common/errors/AppError.js';
import { durationToSeconds } from '../../common/utils/duration.js';
import { clock } from '../../common/utils/clock.js';
import { googleVerifier } from '../../integrations/google/index.js';
import { smsClient } from '../../integrations/sms/index.js';
import { User } from './user.model.js';
import { RefreshToken } from './refreshToken.model.js';
import { OtpCode } from './otp.model.js';
import { toUserDto } from './user.dto.js';

const BCRYPT_COST = 12;
const DAY_MS = 24 * 60 * 60 * 1000;
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const now = () => clock.now();

// ---------- tokens ----------

function signAccessToken(user) {
  return jwt.sign({ role: user.role }, env.jwt.accessSecret, {
    subject: String(user.id),
    expiresIn: durationToSeconds(env.jwt.accessTtl),
    algorithm: 'HS256',
  });
}

async function issueTokens(user) {
  const refreshToken = crypto.randomBytes(48).toString('base64url');
  await RefreshToken.create({
    user: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(now().getTime() + env.jwt.refreshTtlDays * DAY_MS),
  });
  return {
    accessToken: signAccessToken(user),
    refreshToken,
    tokenType: 'Bearer',
    expiresIn: durationToSeconds(env.jwt.accessTtl), // seconds
  };
}

async function authResult(user, extra = {}) {
  return { user: toUserDto(user), ...(await issueTokens(user)), ...extra };
}

const revokeAllTokens = (userId) =>
  RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: now() });

// ---------- email + password ----------

export async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  // A duplicate email is turned into 409 email_taken by the error handler.
  const user = await User.create({ name, email, passwordHash });
  return authResult(user);
}

let dummyHash;

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user?.passwordHash) {
    // Same work as a real check, so response time does not reveal which emails exist.
    dummyHash ??= bcrypt.hashSync('not-a-real-password', BCRYPT_COST);
    await bcrypt.compare(password, dummyHash);
    throw new AppError(401, 'invalid_credentials');
  }
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'invalid_credentials');
  }
  return authResult(user);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError(401, 'unauthorized');
  if (!user.passwordHash) throw new AppError(400, 'no_password_set');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'wrong_password');
  }
  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  await user.save();
  // Every device must sign in again with the new password.
  await revokeAllTokens(user.id);
}

// ---------- refresh / logout ----------

export async function refresh(refreshToken) {
  // One atomic step: only one of two parallel requests can revoke (and so use) the token.
  const record = await RefreshToken.findOneAndUpdate(
    { tokenHash: hashToken(refreshToken), revokedAt: null, expiresAt: { $gt: now() } },
    { revokedAt: now() },
  );
  if (!record) throw new AppError(401, 'invalid_refresh_token');
  const user = await User.findById(record.user);
  if (!user) throw new AppError(401, 'invalid_refresh_token');
  return issueTokens(user);
}

export async function logout({ refreshToken, userId }) {
  if (refreshToken) {
    await RefreshToken.updateOne(
      { tokenHash: hashToken(refreshToken), revokedAt: null },
      { revokedAt: now() },
    );
  } else if (userId) {
    await revokeAllTokens(userId);
  }
}

// ---------- phone OTP ----------

const otpHash = (phone, code) =>
  crypto.createHmac('sha256', env.jwt.accessSecret).update(`${phone}:${code}`).digest('hex');

const isTestPhone = (phone) => env.otp.testPhones.includes(phone);

export async function requestOtp({ phone, lang }) {
  if (isTestPhone(phone)) return; // no SMS; the fixed test code is accepted instead
  const time = now();
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  try {
    // Matches only when the last code is older than the cooldown. If a recent one exists the
    // upsert tries to insert a second row for the phone and hits the unique index.
    await OtpCode.findOneAndUpdate(
      { phone, lastSentAt: { $lte: new Date(time.getTime() - OTP_COOLDOWN_MS) } },
      {
        codeHash: otpHash(phone, code),
        attempts: 0,
        lastSentAt: time,
        expiresAt: new Date(time.getTime() + OTP_TTL_MS),
      },
      { upsert: true },
    );
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(429, 'rate_limited', {
        headers: { 'Retry-After': String(OTP_COOLDOWN_MS / 1000) },
      });
    }
    throw err;
  }
  try {
    await smsClient.sendOtp({ phone, code, lang });
  } catch (err) {
    await OtpCode.deleteOne({ phone }); // let the user try again at once
    throw err;
  }
}

// Uses the code up. Wrong codes count; after 5 the code is dead and a new one is needed.
async function consumeOtp(phone, code) {
  if (isTestPhone(phone)) {
    if (code === env.otp.testCode) return;
    throw new AppError(401, 'invalid_otp');
  }
  const time = now();
  const live = { phone, expiresAt: { $gt: time }, attempts: { $lt: OTP_MAX_ATTEMPTS } };
  const matched = await OtpCode.findOneAndDelete({ ...live, codeHash: otpHash(phone, code) });
  if (matched) return;
  await OtpCode.updateOne(live, { $inc: { attempts: 1 } });
  throw new AppError(401, 'invalid_otp');
}

export async function verifyOtp({ phone, code }) {
  await consumeOtp(phone, code);
  let user = await User.findOne({ phone });
  let isNewUser = false;
  if (!user) {
    try {
      user = await User.create({ phone });
      isNewUser = true;
    } catch (err) {
      if (err.code !== 11000) throw err;
      user = await User.findOne({ phone }); // created by a parallel request
    }
  }
  return authResult(user, { isNewUser });
}

// ---------- Google ----------

export async function loginWithGoogle({ idToken }) {
  const google = await googleVerifier.verify(idToken);
  let user = await User.findOne({ googleId: google.sub });
  let isNewUser = false;

  if (!user && google.email && google.emailVerified) {
    // Same person, different sign-in method: attach Google to the existing email account.
    user = await User.findOne({ email: google.email });
    if (user) {
      user.googleId = google.sub;
      user.avatarUrl ??= google.picture ?? null;
      user.name ||= google.name ?? null;
      await user.save();
    }
  }
  if (!user) {
    user = await User.create({
      googleId: google.sub,
      email: google.emailVerified ? google.email : undefined,
      name: google.name ?? null,
      avatarUrl: google.picture ?? null,
    });
    isNewUser = true;
  }
  return authResult(user, { isNewUser });
}

// ---------- guest ----------

export async function createGuest() {
  const user = await User.create({ isGuest: true });
  return authResult(user);
}

// Turns a guest into a normal account with the SAME user id, so plants and tasks stay.
export async function upgradeGuest(userId, body) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError(401, 'unauthorized');
  if (!user.isGuest) throw new AppError(409, 'not_a_guest');

  if (body.idToken) {
    const google = await googleVerifier.verify(body.idToken);
    if (await User.exists({ googleId: google.sub })) throw new AppError(409, 'google_taken');
    user.googleId = google.sub;
    if (google.emailVerified && google.email) {
      if (await User.exists({ email: google.email })) throw new AppError(409, 'email_taken');
      user.email = google.email;
    }
    user.name ||= google.name ?? null;
    user.avatarUrl ??= google.picture ?? null;
  } else if (body.phone && body.code) {
    // Checked first so a taken number does not burn the user's code.
    if (await User.exists({ phone: body.phone })) throw new AppError(409, 'phone_taken');
    await consumeOtp(body.phone, body.code);
    user.phone = body.phone;
  } else {
    if (await User.exists({ email: body.email })) throw new AppError(409, 'email_taken');
    user.email = body.email;
    user.passwordHash = await bcrypt.hash(body.password, BCRYPT_COST);
    if (body.name) user.name = body.name;
  }

  user.isGuest = false;
  await user.save(); // a parallel duplicate still ends in 409 via the error handler
  await revokeAllTokens(user.id);
  return authResult(user);
}
