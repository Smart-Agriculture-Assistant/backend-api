import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import {
  addPlant,
  api,
  bearer,
  registerUser,
  setNow,
  realClock,
  stubExternals,
} from './helpers/app.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';
import { Place } from '../src/modules/places/place.model.js';
import { UserPlant } from '../src/modules/userPlants/userPlant.model.js';
import { CareTask } from '../src/modules/care/careTask.model.js';
import { CareLog } from '../src/modules/care/careLog.model.js';
import { RefreshToken } from '../src/modules/auth/refreshToken.model.js';
import { User } from '../src/modules/auth/user.model.js';
import { seedCatalog } from '../src/modules/plants/plants.seed.js';

const EN = { 'Accept-Language': 'en' };

beforeAll(async () => {
  await startDb();
  stubExternals();
});
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  await seedCatalog();
  realClock();
});

describe('GET /profile and /me', () => {
  test('returns the full user; /me is the same endpoint', async () => {
    const user = await registerUser({ name: 'Sara' });
    const profile = await api().get('/api/v1/profile').set(user.auth);
    const me = await api().get('/api/v1/me').set(user.auth);
    expect(profile.status).toBe(200);
    expect(me.body).toEqual(profile.body);
    expect(profile.body).toEqual({
      id: user.user.id,
      name: 'Sara',
      email: user.email,
      phone: null,
      isGuest: false,
      avatarUrl: null,
      role: 'user',
      governorate: null,
      city: null,
      language: null,
      userType: null,
      lat: null,
      lng: null,
      createdAt: expect.any(String),
    });
  });
});

describe('PATCH /profile: the fields that were silently dropped now persist', () => {
  test('governorate, language, city, userType and name are saved and returned', async () => {
    const user = await registerUser();
    const res = await api().patch('/api/v1/profile').set(user.auth).send({
      name: 'Sara A.',
      governorate: 'giza',
      city: 'giza',
      language: 'en',
      userType: 'home',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: 'Sara A.',
      governorate: 'giza',
      city: 'giza',
      language: 'en',
      userType: 'home',
    });
    const again = await api().get('/api/v1/me').set(user.auth);
    expect(again.body).toMatchObject({ governorate: 'giza', language: 'en', userType: 'home' });
  });

  test('only the sent fields change', async () => {
    const user = await registerUser({ name: 'Sara' });
    await api()
      .patch('/api/v1/profile')
      .set(user.auth)
      .send({ governorate: 'cairo', language: 'ar' });
    const res = await api().patch('/api/v1/profile').set(user.auth).send({ language: 'en' });
    expect(res.body).toMatchObject({ name: 'Sara', governorate: 'cairo', language: 'en' });
  });

  test('null clears governorate, city and the coordinates', async () => {
    const user = await registerUser();
    await api()
      .patch('/api/v1/profile')
      .set(user.auth)
      .send({ governorate: 'giza', city: 'giza', lat: 30.01, lng: 31.2 });
    const res = await api()
      .patch('/api/v1/profile')
      .set(user.auth)
      .send({ governorate: null, city: null, lat: null, lng: null });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ governorate: null, city: null, lat: null, lng: null });
  });

  test('coordinates are stored as numbers, even when sent as strings', async () => {
    const user = await registerUser();
    const res = await api()
      .patch('/api/v1/profile')
      .set(user.auth)
      .send({ lat: '30.5', lng: '31.25' });
    expect(res.body).toMatchObject({ lat: 30.5, lng: 31.25 });
  });

  test.each([
    [{ language: 'fr' }, 'language', 'language_invalid'],
    [{ userType: 'robot' }, 'userType', 'user_type_invalid'],
    [{ name: '' }, 'name', 'name_length'],
    [{ governorate: 'x'.repeat(61) }, 'governorate', 'text_length'],
    [{ lat: 91, lng: 10 }, 'lat', 'lat_invalid'],
    [{ lat: 10, lng: 181 }, 'lng', 'lng_invalid'],
  ])('%j is refused', async (body, field, code) => {
    const user = await registerUser();
    const res = await api().patch('/api/v1/profile').set(user.auth).send(body);
    expect(res.status).toBe(422);
    expect(res.body.error.details[0]).toMatchObject({ field, code });
  });

  test('latitude and longitude must come together', async () => {
    const user = await registerUser();
    const res = await api().patch('/api/v1/profile').set(user.auth).send({ lat: 30 });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].code).toBe('coordinates_pair');
  });

  test('an empty body, or only unknown fields, is refused', async () => {
    const user = await registerUser();
    for (const body of [{}, { email: 'hack@example.com', role: 'admin' }]) {
      const res = await api().patch('/api/v1/profile').set(user.auth).send(body);
      expect(res.status).toBe(422);
      expect(res.body.error.details[0].code).toBe('no_fields');
    }
  });

  test('role and email cannot be changed here', async () => {
    const user = await registerUser();
    await api()
      .patch('/api/v1/profile')
      .set(user.auth)
      .send({ name: 'New', role: 'admin', email: 'x@example.com' });
    const stored = await User.findById(user.user.id);
    expect(stored.role).toBe('user');
    expect(stored.email).toBe(user.email);
  });
});

describe('reminders', () => {
  test('defaults, then replace, then read back', async () => {
    const user = await registerUser();
    const defaults = await api().get('/api/v1/me/reminders').set(user.auth);
    expect(defaults.body).toEqual({
      enabled: true,
      time: '08:30',
      water: true,
      tasks: true,
      seasonTips: false,
    });
    const next = { enabled: false, time: '19:05', water: true, tasks: false, seasonTips: true };
    const put = await api().put('/api/v1/me/reminders').set(user.auth).send(next);
    expect(put.status).toBe(200);
    expect(put.body).toEqual(next);
    expect((await api().get('/api/v1/profile/reminders').set(user.auth)).body).toEqual(next);
  });

  test('bad values: 422 with field codes', async () => {
    const user = await registerUser();
    const res = await api()
      .put('/api/v1/me/reminders')
      .set(user.auth)
      .send({ enabled: 'yes', time: '25:00', water: true, tasks: true, seasonTips: false });
    expect(res.status).toBe(422);
    expect(res.body.error.details.map((d) => [d.field, d.code])).toEqual([
      ['enabled', 'boolean_invalid'],
      ['time', 'time_invalid'],
    ]);
  });
});

describe('DELETE /profile', () => {
  test('an email account must send its password', async () => {
    const user = await registerUser();
    const missing = await api().delete('/api/v1/profile').set(user.auth);
    expect(missing.status).toBe(422);
    expect(missing.body.error.details[0]).toMatchObject({
      field: 'password',
      code: 'field_required',
    });
    const wrong = await api()
      .delete('/api/v1/profile')
      .set(user.auth)
      .set(EN)
      .send({ password: 'wrong-wrong-1' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.code).toBe('wrong_password');
    expect(await User.countDocuments()).toBe(1);
  });

  test('deleting removes the account, the sessions and ALL the user data', async () => {
    const user = await registerUser();
    const other = await registerUser();
    setNow('2026-12-19T08:00:00Z');
    const { plant } = await addPlant(user.auth, { code: 'basil' });
    await addPlant(other.auth, { code: 'mint' });
    // a plant added today is due tomorrow; create a task and a log for the first user
    setNow('2026-12-20T08:00:00Z');
    const today = await api().get('/api/v1/care/today').set(user.auth);
    await api()
      .post(`/api/v1/care-tasks/${today.body.tasks[0].id}/complete`)
      .set(user.auth)
      .expect(200);
    expect(await CareTask.countDocuments({ user: user.user.id })).toBe(1);
    expect(await CareLog.countDocuments({ user: user.user.id })).toBe(1);

    const res = await api()
      .delete('/api/v1/profile')
      .set(user.auth)
      .send({ password: user.password });
    expect(res.status).toBe(204);

    expect(await User.findById(user.user.id)).toBeNull();
    expect(await RefreshToken.countDocuments({ user: user.user.id })).toBe(0);
    expect(await Place.countDocuments({ user: user.user.id })).toBe(0);
    expect(await UserPlant.countDocuments({ user: user.user.id })).toBe(0);
    expect(await CareTask.countDocuments({ user: user.user.id })).toBe(0);
    expect(await CareLog.countDocuments({ user: user.user.id })).toBe(0);
    // the other user is untouched
    expect(await UserPlant.countDocuments({ user: other.user.id })).toBe(1);
    expect(await Place.countDocuments({ user: other.user.id })).toBe(1);
    // the old token no longer works, and neither does logging in
    expect((await api().get('/api/v1/profile').set(user.auth)).status).toBe(401);
    expect(
      (await api().post('/api/v1/auth/login').send({ email: user.email, password: user.password }))
        .status,
    ).toBe(401);
    expect(plant.id).toBeDefined();
  });

  test('a guest deletes without a password', async () => {
    const guest = (await api().post('/api/v1/auth/guest')).body;
    const res = await api().delete('/api/v1/me').set(bearer(guest.accessToken));
    expect(res.status).toBe(204);
    expect(await User.countDocuments()).toBe(0);
  });
});
