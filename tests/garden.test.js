import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import {
  addPlant,
  api,
  catalogId,
  realClock,
  registerUser,
  setNow,
  stubExternals,
} from './helpers/app.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';
import { Plant } from '../src/modules/plants/plant.model.js';
import { seedCatalog } from '../src/modules/plants/plants.seed.js';

const EN = { 'Accept-Language': 'en' };
let user;

beforeAll(async () => {
  await startDb();
  stubExternals();
});
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  await seedCatalog();
  realClock();
  user = await registerUser();
});

describe('catalog seed', () => {
  test('adds the four plants once and never overwrites a corrected row', async () => {
    expect(await Plant.countDocuments()).toBe(4);
    await Plant.updateOne({ code: 'basil' }, { harvestDays: 50 });
    expect(await seedCatalog()).toBe(0);
    expect((await Plant.findOne({ code: 'basil' })).harvestDays).toBe(50);
  });

  test('a missing plant is added back', async () => {
    await Plant.deleteOne({ code: 'mint' });
    expect(await seedCatalog()).toBe(1);
    expect(await Plant.countDocuments()).toBe(4);
  });
});

describe('GET /plants', () => {
  test('needs a token', async () => {
    expect((await api().get('/api/v1/plants')).status).toBe(401);
  });

  test('the brief example: basil with every field, names in Arabic by default', async () => {
    const res = await api().get('/api/v1/plants').set(user.auth);
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 4, totalPages: 1 });
    expect(res.body.data.map((p) => p.code)).toEqual(['basil', 'mint', 'pepper', 'tomato']);
    const basil = res.body.data.find((p) => p.code === 'basil');
    expect(basil).toEqual({
      id: expect.stringMatching(/^[a-f\d]{24}$/),
      code: 'basil',
      name: 'ريحان',
      difficulty: 'easy',
      wateringIntervalDays: 2,
      sunHoursMin: 6,
      harvestDays: 45,
      bestMonths: [3, 4, 5, 6, 7],
      minPotSize: 'small',
    });
  });

  test('the seed matches the table from the front-end brief', async () => {
    const res = await api().get('/api/v1/plants').set(user.auth);
    const table = Object.fromEntries(
      res.body.data.map((p) => [
        p.code,
        [
          p.difficulty,
          p.wateringIntervalDays,
          p.sunHoursMin,
          p.harvestDays,
          p.bestMonths.join(','),
          p.minPotSize,
        ],
      ]),
    );
    expect(table).toEqual({
      basil: ['easy', 2, 6, 45, '3,4,5,6,7', 'small'],
      mint: ['easy', 2, 3, 60, '2,3,4,5,9,10,11,12', 'small'],
      tomato: ['medium', 2, 6, 90, '1,2,3,8,9', 'large'],
      pepper: ['medium', 3, 6, 100, '2,3,4,7,8', 'medium'],
    });
  });

  test('names follow Accept-Language', async () => {
    const en = await api().get('/api/v1/plants').set(user.auth).set(EN);
    expect(en.body.data.map((p) => p.name)).toEqual(['Basil', 'Mint', 'Pepper', 'Tomato']);
  });

  test('filter by difficulty, search in either language, paging', async () => {
    const easy = await api().get('/api/v1/plants?difficulty=easy').set(user.auth);
    expect(easy.body.data.map((p) => p.code)).toEqual(['basil', 'mint']);
    const english = await api().get('/api/v1/plants?search=tom').set(user.auth);
    expect(english.body.data.map((p) => p.code)).toEqual(['tomato']);
    const arabic = await api()
      .get(`/api/v1/plants?search=${encodeURIComponent('نعن')}`)
      .set(user.auth);
    expect(arabic.body.data.map((p) => p.code)).toEqual(['mint']);
    const regexChars = await api().get('/api/v1/plants?search=.*').set(user.auth);
    expect(regexChars.body.data).toEqual([]);
    const page = await api().get('/api/v1/plants?limit=3&page=2').set(user.auth);
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta).toEqual({ page: 2, limit: 3, total: 4, totalPages: 2 });
  });

  test('bad paging is 422 with codes', async () => {
    const res = await api()
      .get('/api/v1/plants?page=0&limit=500&difficulty=hard-ish')
      .set(user.auth);
    expect(res.status).toBe(422);
    expect(res.body.error.details.map((d) => d.code)).toEqual([
      'page_invalid',
      'limit_invalid',
      'enum_invalid',
    ]);
  });

  test('one plant by id; unknown or malformed id is 404 plant_not_found; inactive is hidden', async () => {
    const id = await catalogId('tomato', user.auth);
    const res = await api().get(`/api/v1/plants/${id}`).set(user.auth).set(EN);
    expect(res.body).toMatchObject({ id, code: 'tomato', name: 'Tomato' });
    for (const bad of ['665f1c2ab3c4d5e6f7a8b9c0', 'abc']) {
      const missing = await api().get(`/api/v1/plants/${bad}`).set(user.auth);
      expect(missing.status).toBe(404);
      expect(missing.body.error.code).toBe('plant_not_found');
    }
    await Plant.updateOne({ code: 'tomato' }, { isActive: false });
    expect((await api().get(`/api/v1/plants/${id}`).set(user.auth)).status).toBe(404);
    expect((await api().get('/api/v1/plants').set(user.auth)).body.meta.total).toBe(3);
  });
});

describe('places', () => {
  test('create and list; a user can have several', async () => {
    expect((await api().get('/api/v1/places').set(user.auth)).body).toEqual({ data: [] });
    const first = await api().post('/api/v1/places').set(user.auth).send({ kind: 'balcony' });
    expect(first.status).toBe(201);
    expect(first.body).toEqual({ id: expect.stringMatching(/^[a-f\d]{24}$/), kind: 'balcony' });
    await api().post('/api/v1/places').set(user.auth).send({ kind: 'roof' }).expect(201);
    const list = await api().get('/api/v1/places').set(user.auth);
    expect(list.body.data.map((p) => p.kind)).toEqual(['balcony', 'roof']);
  });

  test('wrong kind: 422 enum_invalid', async () => {
    const res = await api().post('/api/v1/places').set(user.auth).send({ kind: 'moon' });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0]).toMatchObject({ field: 'kind', code: 'enum_invalid' });
  });

  test("users never see each other's places", async () => {
    await api().post('/api/v1/places').set(user.auth).send({ kind: 'garden' });
    const other = await registerUser();
    expect((await api().get('/api/v1/places').set(other.auth)).body.data).toEqual([]);
  });

  test('needs a token', async () => {
    expect((await api().get('/api/v1/places')).status).toBe(401);
    expect((await api().post('/api/v1/places').send({ kind: 'balcony' })).status).toBe(401);
  });
});

describe('POST /user-plants', () => {
  test('the brief example: response has every field', async () => {
    setNow('2026-12-18T08:00:00Z');
    const { plant, place } = await addPlant(user.auth, { code: 'basil', startedAs: 'seedling' });
    expect(plant).toEqual({
      id: expect.stringMatching(/^[a-f\d]{24}$/),
      plant: { id: await catalogId('basil', user.auth), code: 'basil', name: 'ريحان' },
      placeId: place.id,
      nickname: null,
      potSize: 'medium',
      startedAs: 'seedling',
      stage: 'seedling',
      plantingDate: '2026-12-18',
      addedOn: '2026-12-18',
      lastWateredOn: null,
      photoUrl: null,
    });
  });

  test('plantingDate can be earlier than addedOn; nickname is kept', async () => {
    setNow('2026-12-18T08:00:00Z');
    const { plant } = await addPlant(user.auth, { nickname: 'Bushy', plantingDate: '2026-12-01' });
    expect(plant).toMatchObject({
      nickname: 'Bushy',
      plantingDate: '2026-12-01',
      addedOn: '2026-12-18',
    });
  });

  test('a grown plant starts in the growing stage', async () => {
    const { plant } = await addPlant(user.auth, { startedAs: 'grown' });
    expect(plant.stage).toBe('growing');
  });

  test('"added today" uses the Cairo date, not the UTC date', async () => {
    setNow('2026-12-19T22:30:00Z'); // 00:30 on the 20th in Cairo
    const { plant } = await addPlant(user.auth);
    expect(plant.addedOn).toBe('2026-12-20');
    expect(plant.plantingDate).toBe('2026-12-20');
  });

  test('unknown plant: 404 plant_not_found; unknown place: 404 place_not_found', async () => {
    const place = (await api().post('/api/v1/places').set(user.auth).send({ kind: 'balcony' }))
      .body;
    const base = { placeId: place.id, potSize: 'small', startedAs: 'seed' };
    const noPlant = await api()
      .post('/api/v1/user-plants')
      .set(user.auth)
      .send({ ...base, plantId: '665f1c2ab3c4d5e6f7a8b9c0' });
    expect(noPlant.status).toBe(404);
    expect(noPlant.body.error.code).toBe('plant_not_found');
    const plantId = await catalogId('mint', user.auth);
    const noPlace = await api()
      .post('/api/v1/user-plants')
      .set(user.auth)
      .send({ ...base, plantId, placeId: '665f1c2ab3c4d5e6f7a8b9c0' });
    expect(noPlace.body.error.code).toBe('place_not_found');
  });

  test("another user's place is a 404, same as a missing one", async () => {
    const other = await registerUser();
    const theirPlace = (await api().post('/api/v1/places').set(other.auth).send({ kind: 'roof' }))
      .body;
    const res = await api()
      .post('/api/v1/user-plants')
      .set(user.auth)
      .send({
        plantId: await catalogId('mint', user.auth),
        placeId: theirPlace.id,
        potSize: 'small',
        startedAs: 'seed',
      });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('place_not_found');
  });

  test('validation: required fields, enums, nickname length, dates', async () => {
    const empty = await api().post('/api/v1/user-plants').set(user.auth).send({});
    expect(empty.status).toBe(422);
    expect(empty.body.error.details.map((d) => [d.field, d.code])).toEqual([
      ['plantId', 'field_required'],
      ['placeId', 'field_required'],
      ['potSize', 'enum_invalid'],
      ['startedAs', 'enum_invalid'],
    ]);
    setNow('2026-12-18T08:00:00Z');
    const place = (await api().post('/api/v1/places').set(user.auth).send({ kind: 'balcony' }))
      .body;
    const base = {
      plantId: await catalogId('mint', user.auth),
      placeId: place.id,
      potSize: 'small',
      startedAs: 'seed',
    };
    const bad = [
      [{ nickname: '' }, 'nickname', 'nickname_length'],
      [{ nickname: 'x'.repeat(41) }, 'nickname', 'nickname_length'],
      [{ plantingDate: '2026-02-30' }, 'plantingDate', 'date_invalid'],
      [{ plantingDate: '18/12/2026' }, 'plantingDate', 'date_invalid'],
      [{ plantingDate: '2026-12-19' }, 'plantingDate', 'date_in_future'],
    ];
    for (const [extra, field, code] of bad) {
      const res = await api()
        .post('/api/v1/user-plants')
        .set(user.auth)
        .send({ ...base, ...extra });
      expect(res.status).toBe(422);
      expect(res.body.error.details[0]).toMatchObject({ field, code });
    }
  });

  test('needs a token', async () => {
    expect((await api().post('/api/v1/user-plants').send({})).status).toBe(401);
  });
});

describe('GET, PATCH, DELETE /user-plants', () => {
  test('list is oldest first, with meta, and only my plants', async () => {
    const place = (await api().post('/api/v1/places').set(user.auth).send({ kind: 'balcony' }))
      .body;
    for (const code of ['tomato', 'basil', 'mint']) {
      setNow(`2026-12-1${code.length}T08:00:00Z`);
      await api()
        .post('/api/v1/user-plants')
        .set(user.auth)
        .send({
          plantId: await catalogId(code, user.auth),
          placeId: place.id,
          potSize: 'large',
          startedAs: 'seed',
        })
        .expect(201);
    }
    const other = await registerUser();
    await addPlant(other.auth);
    const res = await api().get('/api/v1/user-plants').set(user.auth);
    expect(res.body.data.map((p) => p.plant.code)).toEqual(['tomato', 'basil', 'mint']);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 3, totalPages: 1 });
    const page2 = await api().get('/api/v1/user-plants?limit=2&page=2').set(user.auth);
    expect(page2.body.data.map((p) => p.plant.code)).toEqual(['mint']);
  });

  test('get one; patch nickname, place, pot, stage, date; null clears the nickname', async () => {
    setNow('2026-12-18T08:00:00Z');
    const { plant } = await addPlant(user.auth, { nickname: 'Old' });
    const newPlace = (await api().post('/api/v1/places').set(user.auth).send({ kind: 'roof' }))
      .body;
    const got = await api().get(`/api/v1/user-plants/${plant.id}`).set(user.auth).set(EN);
    expect(got.body.plant.name).toBe('Basil');

    const patched = await api().patch(`/api/v1/user-plants/${plant.id}`).set(user.auth).send({
      nickname: 'New',
      placeId: newPlace.id,
      potSize: 'large',
      stage: 'flowering',
      plantingDate: '2026-12-10',
    });
    expect(patched.status).toBe(200);
    expect(patched.body).toMatchObject({
      id: plant.id,
      nickname: 'New',
      placeId: newPlace.id,
      potSize: 'large',
      stage: 'flowering',
      plantingDate: '2026-12-10',
      addedOn: '2026-12-18',
    });
    const cleared = await api()
      .patch(`/api/v1/user-plants/${plant.id}`)
      .set(user.auth)
      .send({ nickname: null });
    expect(cleared.body.nickname).toBeNull();
  });

  test('patch: empty body, bad stage, foreign place', async () => {
    const { plant } = await addPlant(user.auth);
    const empty = await api().patch(`/api/v1/user-plants/${plant.id}`).set(user.auth).send({});
    expect(empty.body.error.details[0].code).toBe('no_fields');
    const stage = await api()
      .patch(`/api/v1/user-plants/${plant.id}`)
      .set(user.auth)
      .send({ stage: 'dead' });
    expect(stage.body.error.details[0]).toMatchObject({ field: 'stage', code: 'enum_invalid' });
    const other = await registerUser();
    const theirs = (await api().post('/api/v1/places').set(other.auth).send({ kind: 'field' }))
      .body;
    const foreign = await api()
      .patch(`/api/v1/user-plants/${plant.id}`)
      .set(user.auth)
      .send({ placeId: theirs.id });
    expect(foreign.status).toBe(404);
    expect(foreign.body.error.code).toBe('place_not_found');
  });

  test("another user's plant is 404 user_plant_not_found for get, patch and delete", async () => {
    const { plant } = await addPlant(user.auth);
    const other = await registerUser();
    for (const res of [
      await api().get(`/api/v1/user-plants/${plant.id}`).set(other.auth),
      await api()
        .patch(`/api/v1/user-plants/${plant.id}`)
        .set(other.auth)
        .send({ nickname: 'mine' }),
      await api().delete(`/api/v1/user-plants/${plant.id}`).set(other.auth),
      await api().get('/api/v1/user-plants/not-an-id').set(other.auth),
    ]) {
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('user_plant_not_found');
    }
    expect((await api().get(`/api/v1/user-plants/${plant.id}`).set(user.auth)).status).toBe(200);
  });

  test('delete: 204, then it is gone', async () => {
    const { plant } = await addPlant(user.auth);
    expect((await api().delete(`/api/v1/user-plants/${plant.id}`).set(user.auth)).status).toBe(204);
    expect((await api().get(`/api/v1/user-plants/${plant.id}`).set(user.auth)).status).toBe(404);
    expect((await api().delete(`/api/v1/user-plants/${plant.id}`).set(user.auth)).status).toBe(404);
    expect((await api().get('/api/v1/user-plants').set(user.auth)).body.data).toEqual([]);
  });
});
