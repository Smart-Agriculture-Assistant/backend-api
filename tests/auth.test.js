import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { api, bearer, realClock, registerUser, setNow, stubExternals } from './helpers/app.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';
import { User } from '../src/modules/auth/user.model.js';

let sms;
const EN = { 'Accept-Language': 'en' };
const TEST_PHONE = '+201000000000';

beforeAll(async () => {
  await startDb();
  ({ sent: sms } = stubExternals());
});
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sms.length = 0;
  realClock();
});

describe('register and login (email)', () => {
  test('register returns the user and both tokens', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'Sara', email: 'Sara@Example.com', password: 'password123' });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Sara',
      email: 'sara@example.com',
      phone: null,
      isGuest: false,
      avatarUrl: null,
      role: 'user',
    });
    expect(res.body.user.id).toMatch(/^[a-f\d]{24}$/);
    expect(res.body).toMatchObject({ tokenType: 'Bearer', expiresIn: 900 });
    expect(typeof res.body.accessToken).toBe('string');
    expect(typeof res.body.refreshToken).toBe('string');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('access token carries the user id and role, signed HS256', async () => {
    const { accessToken, user } = await registerUser();
    const decoded = jwt.decode(accessToken, { complete: true });
    expect(decoded.header.alg).toBe('HS256');
    expect(decoded.payload).toMatchObject({ sub: user.id, role: 'user' });
  });

  test('duplicate email: 409 email_taken, in Arabic by default and English on request', async () => {
    const first = await registerUser();
    const body = { name: 'X', email: first.email, password: 'password123' };
    const ar = await api().post('/api/v1/auth/register').send(body);
    expect(ar.status).toBe(409);
    expect(ar.body.error).toEqual({
      code: 'email_taken',
      message: 'هذا البريد الإلكتروني مسجّل بالفعل',
      details: [],
    });
    expect(ar.headers['content-language']).toBe('ar');
    const en = await api().post('/api/v1/auth/register').set(EN).send(body);
    expect(en.body.error.message).toBe('Email already registered');
    expect(en.headers['content-language']).toBe('en');
  });

  test('validation: 422 with a code and a message for every wrong field', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .set(EN)
      .send({ name: '', email: 'nope', password: 'short' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('validation_failed');
    expect(res.body.error.details).toEqual([
      { field: 'name', code: 'name_length', message: 'Name must be 1 to 100 characters' },
      { field: 'email', code: 'email_invalid', message: 'A valid email is required' },
      {
        field: 'password',
        code: 'password_length',
        message: 'Password must be 8 to 72 characters',
      },
    ]);
  });

  test('an Arabic password longer than 72 bytes is refused (bcrypt reads 72 bytes only)', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'A', email: 'a@example.com', password: 'ك'.repeat(40) });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].code).toBe('password_length');
  });

  test('login works; wrong password and unknown email give the same answer', async () => {
    const user = await registerUser();
    const ok = await api()
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password });
    expect(ok.status).toBe(200);
    expect(ok.body.user.id).toBe(user.user.id);
    expect(ok.body.expiresIn).toBe(900);

    const wrong = await api()
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'nope-nope-1' });
    const unknown = await api()
      .post('/api/v1/auth/login')
      .send({ email: 'x@example.com', password: 'password123' });
    for (const res of [wrong, unknown]) {
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('invalid_credentials');
    }
  });
});

describe('refresh and logout', () => {
  test('refresh rotates the token; the old one stops working', async () => {
    const { refreshToken } = await registerUser();
    const first = await api().post('/api/v1/auth/refresh').send({ refreshToken });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ tokenType: 'Bearer', expiresIn: 900 });
    expect(first.body.refreshToken).not.toBe(refreshToken);
    const reused = await api().post('/api/v1/auth/refresh').send({ refreshToken });
    expect(reused.status).toBe(401);
    expect(reused.body.error.code).toBe('invalid_refresh_token');
  });

  test('two parallel refreshes with the same token: only one wins', async () => {
    const { refreshToken } = await registerUser();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => api().post('/api/v1/auth/refresh').send({ refreshToken })),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(results.filter((r) => r.status === 401)).toHaveLength(4);
  });

  test('an expired refresh token is refused', async () => {
    const { refreshToken } = await registerUser();
    setNow(new Date(Date.now() + 31 * 24 * 3600 * 1000).toISOString());
    const res = await api().post('/api/v1/auth/refresh').send({ refreshToken });
    expect(res.status).toBe(401);
  });

  test('logout with a refresh token ends that session', async () => {
    const { refreshToken } = await registerUser();
    expect((await api().post('/api/v1/auth/logout').send({ refreshToken })).status).toBe(204);
    expect((await api().post('/api/v1/auth/refresh').send({ refreshToken })).status).toBe(401);
    // logging out twice is fine
    expect((await api().post('/api/v1/auth/logout').send({ refreshToken })).status).toBe(204);
  });

  test('logout without a body but with an access token ends every session', async () => {
    const user = await registerUser();
    const second = await api()
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: user.password });
    expect((await api().post('/api/v1/auth/logout').set(user.auth)).status).toBe(204);
    for (const token of [user.refreshToken, second.body.refreshToken]) {
      expect((await api().post('/api/v1/auth/refresh').send({ refreshToken: token })).status).toBe(
        401,
      );
    }
  });

  test('logout with nothing at all is still 204', async () => {
    expect((await api().post('/api/v1/auth/logout')).status).toBe(204);
  });
});

describe('change password', () => {
  test('wrong current password: 400 wrong_password', async () => {
    const user = await registerUser();
    const res = await api()
      .post('/api/v1/auth/change-password')
      .set(user.auth)
      .send({ currentPassword: 'wrong-wrong-1', newPassword: 'another-pass-1' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('wrong_password');
  });

  test('the new password must differ from the current one', async () => {
    const user = await registerUser();
    const res = await api()
      .post('/api/v1/auth/change-password')
      .set(user.auth)
      .send({ currentPassword: user.password, newPassword: user.password });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0]).toMatchObject({
      field: 'newPassword',
      code: 'password_same_as_current',
    });
  });

  test('success: 204, old sessions end, the new password logs in', async () => {
    const user = await registerUser();
    const res = await api()
      .post('/api/v1/auth/change-password')
      .set(user.auth)
      .send({ currentPassword: user.password, newPassword: 'another-pass-1' });
    expect(res.status).toBe(204);
    expect(
      (await api().post('/api/v1/auth/refresh').send({ refreshToken: user.refreshToken })).status,
    ).toBe(401);
    expect(
      (await api().post('/api/v1/auth/login').send({ email: user.email, password: user.password }))
        .status,
    ).toBe(401);
    expect(
      (
        await api()
          .post('/api/v1/auth/login')
          .send({ email: user.email, password: 'another-pass-1' })
      ).status,
    ).toBe(200);
  });

  test('needs a token', async () => {
    const res = await api().post('/api/v1/auth/change-password').send({});
    expect(res.status).toBe(401);
  });
});

describe('phone OTP', () => {
  test('request sends an SMS; verify signs in and creates the account', async () => {
    const request = await api()
      .post('/api/v1/auth/otp/request')
      .set(EN)
      .send({ phone: '+201001234567' });
    expect(request.status).toBe(204);
    expect(sms).toHaveLength(1);
    expect(sms[0]).toMatchObject({ phone: '+201001234567', lang: 'en' });
    expect(sms[0].code).toMatch(/^\d{6}$/);

    const verify = await api()
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+201001234567', code: sms[0].code });
    expect(verify.status).toBe(200);
    expect(verify.body).toMatchObject({ isNewUser: true, tokenType: 'Bearer', expiresIn: 900 });
    expect(verify.body.user).toMatchObject({
      phone: '+201001234567',
      email: null,
      isGuest: false,
      name: null,
    });

    // signing in again with a new code gives the same account
    await api().post('/api/v1/auth/otp/request').send({ phone: '+201001234567' }).expect(204);
    const again = await api()
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+201001234567', code: sms[1].code });
    expect(again.body.isNewUser).toBe(false);
    expect(again.body.user.id).toBe(verify.body.user.id);
  });

  test('a code works once', async () => {
    await api().post('/api/v1/auth/otp/request').send({ phone: '+201001234567' });
    const body = { phone: '+201001234567', code: sms[0].code };
    expect((await api().post('/api/v1/auth/otp/verify').send(body)).status).toBe(200);
    const second = await api().post('/api/v1/auth/otp/verify').send(body);
    expect(second.status).toBe(401);
    expect(second.body.error.code).toBe('invalid_otp');
  });

  test('a second request within 60 seconds: 429 rate_limited with Retry-After', async () => {
    await api().post('/api/v1/auth/otp/request').send({ phone: '+201001234567' }).expect(204);
    const res = await api().post('/api/v1/auth/otp/request').send({ phone: '+201001234567' });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('rate_limited');
    expect(res.headers['retry-after']).toBe('60');
    expect(sms).toHaveLength(1);
  });

  test('5 wrong codes kill the code, even the right one after that', async () => {
    await api().post('/api/v1/auth/otp/request').send({ phone: '+201001234567' });
    const right = sms[0].code;
    const wrong = right === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i += 1) {
      const res = await api()
        .post('/api/v1/auth/otp/verify')
        .send({ phone: '+201001234567', code: wrong });
      expect(res.body.error.code).toBe('invalid_otp');
    }
    const res = await api()
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+201001234567', code: right });
    expect(res.status).toBe(401);
  });

  test('a code expires after 5 minutes', async () => {
    await api().post('/api/v1/auth/otp/request').send({ phone: '+201001234567' });
    setNow(new Date(Date.now() + 5 * 60_000 + 1000).toISOString());
    const res = await api()
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+201001234567', code: sms[0].code });
    expect(res.status).toBe(401);
  });

  test('a failed SMS does not block the next try', async () => {
    const { smsClient } = await import('../src/integrations/sms/index.js');
    const { AppError } = await import('../src/common/errors/AppError.js');
    const original = smsClient.sendOtp;
    smsClient.sendOtp = async () => {
      throw new AppError(503, 'provider_unavailable');
    };
    const failed = await api().post('/api/v1/auth/otp/request').send({ phone: '+201001234567' });
    expect(failed.status).toBe(503);
    expect(failed.body.error.code).toBe('provider_unavailable');
    smsClient.sendOtp = original;
    await api().post('/api/v1/auth/otp/request').send({ phone: '+201001234567' }).expect(204);
  });

  test('test numbers: no SMS, fixed code', async () => {
    await api().post('/api/v1/auth/otp/request').send({ phone: TEST_PHONE }).expect(204);
    expect(sms).toHaveLength(0);
    const bad = await api()
      .post('/api/v1/auth/otp/verify')
      .send({ phone: TEST_PHONE, code: '654321' });
    expect(bad.status).toBe(401);
    const ok = await api()
      .post('/api/v1/auth/otp/verify')
      .send({ phone: TEST_PHONE, code: '123456' });
    expect(ok.status).toBe(200);
    expect(ok.body.user.phone).toBe(TEST_PHONE);
  });

  test('Egyptian local format is accepted and normalized', async () => {
    await api().post('/api/v1/auth/otp/request').send({ phone: '0100 123 4567' }).expect(204);
    expect(sms[0].phone).toBe('+201001234567');
  });

  test('bad phone and bad code formats: 422 with field codes', async () => {
    const phone = await api().post('/api/v1/auth/otp/request').set(EN).send({ phone: '12345' });
    expect(phone.status).toBe(422);
    expect(phone.body.error.details[0]).toMatchObject({ field: 'phone', code: 'phone_invalid' });
    const code = await api()
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+201001234567', code: '12ab' });
    expect(code.body.error.details[0]).toMatchObject({ field: 'code', code: 'otp_format' });
  });
});

describe('Google', () => {
  test('first sign-in creates the account, the next one finds it', async () => {
    const first = await api().post('/api/v1/auth/google').send({ idToken: 'alice-google-token' });
    expect(first.status).toBe(200);
    expect(first.body.isNewUser).toBe(true);
    expect(first.body.user).toMatchObject({
      email: 'alice-google-token@example.com',
      name: 'Google User',
      avatarUrl: 'https://example.com/p.png',
      isGuest: false,
    });
    const second = await api().post('/api/v1/auth/google').send({ idToken: 'alice-google-token' });
    expect(second.body.isNewUser).toBe(false);
    expect(second.body.user.id).toBe(first.body.user.id);
  });

  test('Google with the email of an existing account links to it', async () => {
    const existing = await registerUser({ email: 'bob-google-token@example.com' });
    const res = await api().post('/api/v1/auth/google').send({ idToken: 'bob-google-token' });
    expect(res.body.isNewUser).toBe(false);
    expect(res.body.user.id).toBe(existing.user.id);
    // and the email + password still works
    await api()
      .post('/api/v1/auth/login')
      .send({ email: existing.email, password: existing.password })
      .expect(200);
  });

  test('an invalid token: 401 invalid_google_token', async () => {
    const res = await api().post('/api/v1/auth/google').send({ idToken: 'bad-google-token-123' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('invalid_google_token');
  });

  test('missing idToken: 422', async () => {
    const res = await api().post('/api/v1/auth/google').send({});
    expect(res.status).toBe(422);
  });
});

describe('guest', () => {
  test('creates a guest who can use the API', async () => {
    const res = await api().post('/api/v1/auth/guest');
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ isGuest: true, email: null, phone: null, name: null });
    const profile = await api().get('/api/v1/profile').set(bearer(res.body.accessToken));
    expect(profile.status).toBe(200);
    expect(profile.body.isGuest).toBe(true);
  });

  test('many guests can exist (no email or phone clash)', async () => {
    const ids = new Set();
    for (let i = 0; i < 3; i += 1) ids.add((await api().post('/api/v1/auth/guest')).body.user.id);
    expect(ids.size).toBe(3);
    expect(await User.countDocuments({ isGuest: true })).toBe(3);
  });

  test('upgrade with email + password keeps the same user id', async () => {
    const guest = (await api().post('/api/v1/auth/guest')).body;
    const res = await api()
      .post('/api/v1/auth/guest/upgrade')
      .set(bearer(guest.accessToken))
      .send({ email: 'new@example.com', password: 'password123', name: 'Nora' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      id: guest.user.id,
      isGuest: false,
      email: 'new@example.com',
      name: 'Nora',
    });
    // old refresh token is revoked, new tokens work, password login works
    expect(
      (await api().post('/api/v1/auth/refresh').send({ refreshToken: guest.refreshToken })).status,
    ).toBe(401);
    expect(
      (await api().post('/api/v1/auth/refresh').send({ refreshToken: res.body.refreshToken }))
        .status,
    ).toBe(200);
    expect(
      (
        await api()
          .post('/api/v1/auth/login')
          .send({ email: 'new@example.com', password: 'password123' })
      ).status,
    ).toBe(200);
  });

  test('upgrade with phone + code', async () => {
    const guest = (await api().post('/api/v1/auth/guest')).body;
    const res = await api()
      .post('/api/v1/auth/guest/upgrade')
      .set(bearer(guest.accessToken))
      .send({ phone: TEST_PHONE, code: '123456' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: guest.user.id, phone: TEST_PHONE, isGuest: false });
  });

  test('upgrade with Google', async () => {
    const guest = (await api().post('/api/v1/auth/guest')).body;
    const res = await api()
      .post('/api/v1/auth/guest/upgrade')
      .set(bearer(guest.accessToken))
      .send({ idToken: 'carol-google-token' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      id: guest.user.id,
      email: 'carol-google-token@example.com',
      isGuest: false,
    });
    const login = await api().post('/api/v1/auth/google').send({ idToken: 'carol-google-token' });
    expect(login.body.user.id).toBe(guest.user.id);
  });

  test('upgrade conflicts: 409 and the guest stays a guest', async () => {
    const taken = await registerUser();
    const guest = (await api().post('/api/v1/auth/guest')).body;
    const res = await api()
      .post('/api/v1/auth/guest/upgrade')
      .set(bearer(guest.accessToken))
      .send({ email: taken.email, password: 'password123' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('email_taken');
    expect((await api().get('/api/v1/profile').set(bearer(guest.accessToken))).body.isGuest).toBe(
      true,
    );
  });

  test('a taken phone does not burn the OTP code', async () => {
    await api().post('/api/v1/auth/otp/verify').send({ phone: TEST_PHONE, code: '123456' });
    const guest = (await api().post('/api/v1/auth/guest')).body;
    const res = await api()
      .post('/api/v1/auth/guest/upgrade')
      .set(bearer(guest.accessToken))
      .send({ phone: TEST_PHONE, code: '123456' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('phone_taken');
  });

  test('only guests can upgrade; the body must name a method', async () => {
    const user = await registerUser();
    const notGuest = await api()
      .post('/api/v1/auth/guest/upgrade')
      .set(user.auth)
      .send({ email: 'x@example.com', password: 'password123' });
    expect(notGuest.status).toBe(409);
    expect(notGuest.body.error.code).toBe('not_a_guest');

    const guest = (await api().post('/api/v1/auth/guest')).body;
    const empty = await api()
      .post('/api/v1/auth/guest/upgrade')
      .set(bearer(guest.accessToken))
      .send({});
    expect(empty.status).toBe(422);
    expect(empty.body.error.details[0].code).toBe('auth_method_required');
    expect((await api().post('/api/v1/auth/guest/upgrade').send({})).status).toBe(401);
  });
});

describe('accounts without a password', () => {
  test('cannot sign in by email, and change-password says why', async () => {
    const otp = (
      await api().post('/api/v1/auth/otp/verify').send({ phone: TEST_PHONE, code: '123456' })
    ).body;
    await User.updateOne({ _id: otp.user.id }, { email: 'phone-user@example.com' });
    const login = await api()
      .post('/api/v1/auth/login')
      .send({ email: 'phone-user@example.com', password: 'password123' });
    expect(login.status).toBe(401);
    expect(login.body.error.code).toBe('invalid_credentials');
    const change = await api()
      .post('/api/v1/auth/change-password')
      .set(bearer(otp.accessToken))
      .send({ currentPassword: 'password123', newPassword: 'another-pass-1' });
    expect(change.status).toBe(400);
    expect(change.body.error.code).toBe('no_password_set');
  });
});
