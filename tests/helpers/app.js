import request from 'supertest';
import app from '../../src/app.js';
import { clock } from '../../src/common/utils/clock.js';
import { googleVerifier } from '../../src/integrations/google/index.js';
import { smsClient } from '../../src/integrations/sms/index.js';
import { weatherClient } from '../../src/integrations/weather/openMeteo.js';
import { seedCatalog } from '../../src/modules/plants/plants.seed.js';

export { app, request, seedCatalog, clock };

export const api = () => request(app);

// Time: tests decide "now". 10:00 in Cairo (UTC+2 in winter) is 08:00 UTC.
export const setNow = (iso) => {
  clock.now = () => new Date(iso);
};
export const realClock = () => {
  clock.now = () => new Date();
};

// Stubs for everything that talks to the outside world.
export function stubExternals() {
  const sent = [];
  smsClient.sendOtp = async (message) => {
    sent.push(message);
  };
  weatherClient.getToday = async () => ({ maxC: 20, rainMm: 0 });
  googleVerifier.verify = async (idToken) => {
    if (idToken === 'bad-google-token-123') {
      const { AppError } = await import('../../src/common/errors/AppError.js');
      throw new AppError(401, 'invalid_google_token');
    }
    return {
      sub: `google-${idToken}`,
      email: `${idToken}@example.com`,
      emailVerified: true,
      name: 'Google User',
      picture: 'https://example.com/p.png',
    };
  };
  return { sent };
}

export const setWeather = (value) => {
  weatherClient.getToday = async () => value;
};

let counter = 0;
export async function registerUser(overrides = {}) {
  counter += 1;
  const body = {
    name: 'Sara',
    email: `user${counter}-${Date.now()}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await api().post('/api/v1/auth/register').send(body);
  if (res.status !== 201)
    throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return {
    ...res.body,
    email: body.email,
    password: body.password,
    auth: bearer(res.body.accessToken),
  };
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

export async function catalogId(code, auth) {
  const res = await api().get('/api/v1/plants?limit=100').set(auth);
  return res.body.data.find((p) => p.code === code).id;
}

// Adds a place and a plant for a user; returns their ids.
export async function addPlant(auth, { code = 'basil', kind = 'balcony', ...plant } = {}) {
  const place = (await api().post('/api/v1/places').set(auth).send({ kind })).body;
  const created = await api()
    .post('/api/v1/user-plants')
    .set(auth)
    .send({
      plantId: await catalogId(code, auth),
      placeId: place.id,
      potSize: 'medium',
      startedAs: 'seedling',
      ...plant,
    });
  if (created.status !== 201) throw new Error(`add plant failed: ${JSON.stringify(created.body)}`);
  return { plant: created.body, place };
}
