import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import {
  addPlant,
  api,
  realClock,
  registerUser,
  setNow,
  setWeather,
  stubExternals,
} from './helpers/app.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';
import { CareLog } from '../src/modules/care/careLog.model.js';
import { CareTask } from '../src/modules/care/careTask.model.js';
import { UserPlant } from '../src/modules/userPlants/userPlant.model.js';
import { seedCatalog } from '../src/modules/plants/plants.seed.js';
import { resolveCoordinates } from '../src/integrations/weather/locations.js';

// 10:00 in Cairo is 08:00 UTC in winter.
const DEC = (day) => `2026-12-${day}T08:00:00Z`;
const today = (auth) => api().get('/api/v1/care/today').set(auth);
const action = (auth, id, name) => api().post(`/api/v1/care-tasks/${id}/${name}`).set(auth);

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
  stubExternals();
  user = await registerUser();
});

// One basil, added on 18 Dec, medium pot, balcony.
async function basilAddedOn18() {
  setNow(DEC(18));
  return addPlant(user.auth, { code: 'basil' });
}

describe('GET /care/today', () => {
  test('no plants: an empty list, not an error', async () => {
    setNow(DEC(20));
    const res = await today(user.auth);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ date: '2026-12-20', weather: { maxC: 20, rainMm: 0 }, tasks: [] });
  });

  test('needs a token', async () => {
    expect((await api().get('/api/v1/care/today')).status).toBe(401);
  });

  test('a new plant is not due on the first day, and is there the next day', async () => {
    await basilAddedOn18();
    const first = await today(user.auth);
    expect(first.body.date).toBe('2026-12-18');
    expect(first.body.tasks).toEqual([]);

    setNow(DEC(19));
    const next = await today(user.auth);
    expect(next.body.tasks).toHaveLength(1);
  });

  test('a task has exactly the fields of the brief', async () => {
    const { plant, place } = await basilAddedOn18();
    setNow(DEC(19));
    const { tasks } = (await today(user.auth)).body;
    expect(tasks[0]).toEqual({
      id: expect.stringMatching(/^[a-f\d]{24}$/),
      userPlantId: plant.id,
      placeId: place.id,
      type: 'water',
      reason: 'catch_up',
      amountCups: 1,
      bestTime: 'any',
      optional: false,
      snoozedUntil: null,
    });
  });

  test('the task id stays the same from day to day', async () => {
    await basilAddedOn18();
    setNow(DEC(19));
    const a = (await today(user.auth)).body.tasks[0].id;
    expect((await today(user.auth)).body.tasks[0].id).toBe(a);
    setNow(DEC(20));
    expect((await today(user.auth)).body.tasks[0].id).toBe(a);
    expect(await CareTask.countDocuments()).toBe(1);
  });

  test('"today" is the Cairo date, never the UTC date', async () => {
    await basilAddedOn18();
    setNow('2026-12-19T22:30:00Z'); // still the 19th in UTC, already the 20th in Cairo
    const res = await today(user.auth);
    expect(res.body.date).toBe('2026-12-20');
    expect(res.body.tasks).toHaveLength(1);
    setNow('2026-12-18T21:59:00Z'); // 23:59 on the 18th in Cairo
    expect((await today(user.auth)).body.date).toBe('2026-12-18');
  });

  test('tasks follow the order of GET /user-plants (oldest first); size and season set the details', async () => {
    setNow('2026-07-09T08:00:00Z');
    await addPlant(user.auth, { code: 'tomato', potSize: 'large' });
    setNow('2026-07-10T08:00:00Z');
    const place = (await api().get('/api/v1/places').set(user.auth)).body.data[0];
    const mintId = (await api().get('/api/v1/plants').set(user.auth)).body.data.find(
      (p) => p.code === 'mint',
    ).id;
    await api()
      .post('/api/v1/user-plants')
      .set(user.auth)
      .send({ plantId: mintId, placeId: place.id, potSize: 'small', startedAs: 'seedling' })
      .expect(201);
    setNow('2026-07-11T08:00:00Z');
    const { tasks } = (await today(user.auth)).body;
    expect(tasks).toHaveLength(2);
    const plants = (await api().get('/api/v1/user-plants').set(user.auth)).body.data;
    expect(tasks.map((t) => t.userPlantId)).toEqual(plants.map((p) => p.id));
    expect(tasks.map((t) => [t.amountCups, t.bestTime])).toEqual([
      [2, 'morning'], // large pot, July
      [0.5, 'morning'], // small pot, July
    ]);
  });

  test('weather down: weather is null and the list is still calculated', async () => {
    await basilAddedOn18();
    setNow(DEC(19));
    setWeather(null);
    const res = await today(user.auth);
    expect(res.status).toBe(200);
    expect(res.body.weather).toBeNull();
    expect(res.body.tasks).toHaveLength(1);
  });

  test('weather changes the answer: a cold day pushes watering back', async () => {
    const { plant } = await basilAddedOn18();
    await UserPlant.updateOne({ _id: plant.id }, { lastWateredOn: '2026-12-17' }); // due 12-20
    setNow(DEC(20));
    setWeather({ maxC: 14, rainMm: 0 });
    expect((await today(user.auth)).body.tasks).toEqual([]);
    setWeather({ maxC: 22, rainMm: 0 });
    const { tasks } = (await today(user.auth)).body;
    expect(tasks).toHaveLength(1);
    expect(tasks[0].reason).toBe('schedule');
  });

  test('the user location (governorate/city/coordinates) picks the weather place', () => {
    expect(resolveCoordinates({})).toEqual({ lat: 30.04, lng: 31.24 });
    expect(resolveCoordinates({ governorate: 'Aswan' }).lat).toBe(24.09);
    expect(resolveCoordinates({ city: 'giza', governorate: 'aswan' }).lat).toBe(30.01);
    expect(resolveCoordinates({ governorate: 'Kafr El-Sheikh' }).lat).toBe(31.11);
    expect(resolveCoordinates({ lat: 1, lng: 2, city: 'giza' })).toEqual({ lat: 1, lng: 2 });
    expect(resolveCoordinates({ governorate: 'atlantis' })).toEqual({ lat: 30.04, lng: 31.24 });
  });
});

describe('complete and undo', () => {
  async function dueTask() {
    const made = await basilAddedOn18();
    setNow(DEC(19));
    const before = (await today(user.auth)).body;
    return { ...made, before, id: before.tasks[0].id };
  }

  test('complete answers with the new list and sets lastWateredOn to today', async () => {
    const { id, plant } = await dueTask();
    const res = await action(user.auth, id, 'complete');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ date: '2026-12-19', tasks: [] });
    const got = await api().get(`/api/v1/user-plants/${plant.id}`).set(user.auth);
    expect(got.body.lastWateredOn).toBe('2026-12-19');
    expect(await CareLog.countDocuments()).toBe(1);
  });

  test('a double tap is safe: 200 and no second log', async () => {
    const { id } = await dueTask();
    await action(user.auth, id, 'complete').expect(200);
    const again = await action(user.auth, id, 'complete');
    expect(again.status).toBe(200);
    expect(await CareLog.countDocuments()).toBe(1);
  });

  test('two taps at the same moment still write one log', async () => {
    const { id } = await dueTask();
    const results = await Promise.all([
      action(user.auth, id, 'complete'),
      action(user.auth, id, 'complete'),
      action(user.auth, id, 'complete'),
    ]);
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(await CareLog.countDocuments()).toBe(1);
  });

  test('complete then undo gives exactly the same list as before', async () => {
    const { id, before } = await dueTask();
    await action(user.auth, id, 'complete').expect(200);
    const undone = await action(user.auth, id, 'undo');
    expect(undone.status).toBe(200);
    expect(undone.body).toEqual(before);
    expect(await CareLog.countDocuments()).toBe(0);
  });

  test('undo restores noWaterBefore and the snooze too', async () => {
    const { id, plant } = await dueTask();
    await UserPlant.updateOne({ _id: plant.id }, { noWaterBefore: '2026-12-19' });
    await api()
      .patch(`/api/v1/care-tasks/${id}`)
      .set(user.auth)
      .send({ snoozedUntil: '2026-12-19T20:00:00+02:00' })
      .expect(200);
    const before = (await today(user.auth)).body;
    await action(user.auth, id, 'complete').expect(200);
    const stored = await UserPlant.findById(plant.id);
    expect(stored.noWaterBefore).toBeNull();
    const undone = await action(user.auth, id, 'undo');
    expect(undone.body).toEqual(before);
    expect((await UserPlant.findById(plant.id)).noWaterBefore).toBe('2026-12-19');
    expect(before.tasks[0].snoozedUntil).toBe('2026-12-19T18:00:00.000Z');
  });

  test('nothing to undo: 409 nothing_to_undo (never done, already undone, or another day)', async () => {
    const { id } = await dueTask();
    const none = await action(user.auth, id, 'undo');
    expect(none.status).toBe(409);
    expect(none.body.error.code).toBe('nothing_to_undo');

    await action(user.auth, id, 'complete');
    await action(user.auth, id, 'undo').expect(200);
    await action(user.auth, id, 'undo').expect(409);

    await action(user.auth, id, 'complete');
    setNow(DEC(20)); // next day: undo is for the same day only
    const late = await action(user.auth, id, 'undo');
    expect(late.status).toBe(409);
    expect(late.body.error.code).toBe('nothing_to_undo');
  });

  test('a task that is not due and was not done today: 409 task_not_due', async () => {
    const { id } = await dueTask();
    await action(user.auth, id, 'complete').expect(200);
    setNow(DEC(20)); // basil in December is watered every 3 days: next one is the 22nd
    const res = await action(user.auth, id, 'complete');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('task_not_due');
    expect(await CareLog.countDocuments()).toBe(1);
  });

  test('after completing, the plant comes back when the interval has passed', async () => {
    const { id } = await dueTask();
    await action(user.auth, id, 'complete');
    setNow(DEC(21));
    expect((await today(user.auth)).body.tasks).toEqual([]);
    setNow(DEC(22));
    const back = (await today(user.auth)).body.tasks;
    expect(back).toHaveLength(1);
    expect(back[0].id).toBe(id);
    expect(back[0].reason).toBe('schedule');
  });

  test('a hot day does not bring a just-watered plant back the same day', async () => {
    const { id } = await dueTask();
    await action(user.auth, id, 'complete');
    setWeather({ maxC: 44, rainMm: 0 });
    expect((await today(user.auth)).body.tasks).toEqual([]);
  });
});

describe('snooze (postpone)', () => {
  async function dueTask() {
    await basilAddedOn18();
    setNow(DEC(19));
    return (await today(user.auth)).body.tasks[0].id;
  }
  const patch = (id, body) => api().patch(`/api/v1/care-tasks/${id}`).set(user.auth).send(body);

  test("the task stays in today's list with snoozedUntil set", async () => {
    const id = await dueTask();
    const res = await patch(id, { snoozedUntil: '2026-12-19T15:00:00+02:00' });
    expect(res.status).toBe(200);
    expect(res.body.tasks).toHaveLength(1);
    expect(res.body.tasks[0]).toMatchObject({ id, snoozedUntil: '2026-12-19T13:00:00.000Z' });
  });

  test('null clears it; the next day it is gone from the list', async () => {
    const id = await dueTask();
    await patch(id, { snoozedUntil: '2026-12-19T22:00:00+02:00' }).expect(200);
    expect((await patch(id, { snoozedUntil: null })).body.tasks[0].snoozedUntil).toBeNull();
    await patch(id, { snoozedUntil: '2026-12-19T22:00:00+02:00' });
    setNow(DEC(20));
    expect((await today(user.auth)).body.tasks[0].snoozedUntil).toBeNull();
  });

  test.each([
    ['in the past', '2026-12-19T09:00:00+02:00'],
    ['tomorrow', '2026-12-20T09:00:00+02:00'],
    ['no time zone', '2026-12-19T15:00:00'],
    ['not a date', 'later'],
  ])('%s: 422 snooze_invalid', async (_name, value) => {
    const id = await dueTask();
    const res = await patch(id, { snoozedUntil: value });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0]).toMatchObject({
      field: 'snoozedUntil',
      code: 'snooze_invalid',
    });
  });

  test('the field is required', async () => {
    const id = await dueTask();
    expect((await patch(id, {})).status).toBe(422);
  });
});

describe('skip and soil-wet', () => {
  async function dueTask() {
    const made = await basilAddedOn18();
    setNow(DEC(19));
    return { ...made, id: (await today(user.auth)).body.tasks[0].id };
  }

  test('watering cannot be skipped: 409 task_not_skippable', async () => {
    const { id } = await dueTask();
    const res = await action(user.auth, id, 'skip');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('task_not_skippable');
  });

  test('soil is still wet: the task leaves today, the plant waits until tomorrow, once per day', async () => {
    const { id, plant } = await dueTask();
    const res = await action(user.auth, id, 'soil-wet');
    expect(res.status).toBe(200);
    expect(res.body.tasks).toEqual([]);
    let stored = await UserPlant.findById(plant.id);
    expect(stored).toMatchObject({ wetTaps: 1, noWaterBefore: '2026-12-20' });

    await action(user.auth, id, 'soil-wet').expect(200); // same day again: nothing changes
    stored = await UserPlant.findById(plant.id);
    expect(stored.wetTaps).toBe(1);

    setNow(DEC(20));
    expect((await today(user.auth)).body.tasks).toHaveLength(1); // tomorrow it is due again
  });

  test('wet taps stop counting at 4', async () => {
    const { id, plant } = await dueTask();
    for (let day = 19; day < 26; day += 1) {
      setNow(DEC(day));
      await UserPlant.updateOne({ _id: plant.id }, { lastWateredOn: null });
      await action(user.auth, id, 'soil-wet').expect(200);
    }
    expect((await UserPlant.findById(plant.id)).wetTaps).toBe(4);
  });
});

describe('ownership and cleanup', () => {
  test("another user's task, or a made-up id, is 404 task_not_found", async () => {
    await basilAddedOn18();
    setNow(DEC(19));
    const id = (await today(user.auth)).body.tasks[0].id;
    const other = await registerUser();
    for (const name of ['complete', 'undo', 'skip', 'soil-wet']) {
      for (const taskId of [id, '665f1c2ab3c4d5e6f7a8b9c0', 'nope']) {
        const res = await action(other.auth, taskId, name);
        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('task_not_found');
      }
    }
    const patch = await api()
      .patch(`/api/v1/care-tasks/${id}`)
      .set(other.auth)
      .send({ snoozedUntil: null });
    expect(patch.status).toBe(404);
    expect((await today(user.auth)).body.tasks).toHaveLength(1); // untouched
  });

  test('all actions need a token', async () => {
    for (const name of ['complete', 'undo', 'skip', 'soil-wet']) {
      expect((await api().post(`/api/v1/care-tasks/665f1c2ab3c4d5e6f7a8b9c0/${name}`)).status).toBe(
        401,
      );
    }
  });

  test('deleting a plant deletes its tasks and logs, and it leaves the list', async () => {
    const { plant } = await basilAddedOn18();
    setNow(DEC(19));
    const id = (await today(user.auth)).body.tasks[0].id;
    await action(user.auth, id, 'complete').expect(200);
    expect(await CareTask.countDocuments()).toBe(1);
    expect(await CareLog.countDocuments()).toBe(1);

    await api().delete(`/api/v1/user-plants/${plant.id}`).set(user.auth).expect(204);
    expect(await CareTask.countDocuments()).toBe(0);
    expect(await CareLog.countDocuments()).toBe(0);
    expect((await action(user.auth, id, 'complete')).status).toBe(404);
    expect((await today(user.auth)).body.tasks).toEqual([]);
  });

  test("two users with the same plant never see each other's tasks", async () => {
    await basilAddedOn18();
    const other = await registerUser();
    await addPlant(other.auth, { code: 'basil' });
    setNow(DEC(19));
    const mine = (await today(user.auth)).body.tasks;
    const theirs = (await today(other.auth)).body.tasks;
    expect(mine).toHaveLength(1);
    expect(theirs).toHaveLength(1);
    expect(mine[0].id).not.toBe(theirs[0].id);
  });
});

describe('the "Done when" checklist from the brief', () => {
  test('register, add a place, add basil, see it in the list; it appears next day; complete+undo; second user gets 404', async () => {
    setNow(DEC(18));
    const { plant } = await addPlant(user.auth, { code: 'basil' });
    expect((await api().get('/api/v1/user-plants').set(user.auth)).body.data[0].id).toBe(plant.id);
    expect((await today(user.auth)).body.tasks).toEqual([]);
    setNow(DEC(19));
    const before = (await today(user.auth)).body;
    expect(before.tasks).toHaveLength(1);
    await action(user.auth, before.tasks[0].id, 'complete').expect(200);
    const back = await action(user.auth, before.tasks[0].id, 'undo');
    expect(back.body).toEqual(before);
    const other = await registerUser();
    expect((await api().get(`/api/v1/user-plants/${plant.id}`).set(other.auth)).status).toBe(404);
  });
});
