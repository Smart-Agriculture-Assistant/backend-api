import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { api, bearer, registerUser, stubExternals } from './helpers/app.js';
import { startDb, stopDb } from './helpers/db.js';

const EN = { 'Accept-Language': 'en' };

beforeAll(async () => {
  await startDb();
  stubExternals();
});
afterAll(stopDb);

describe('one error shape everywhere', () => {
  test('unknown route: 404 route_not_found, Arabic by default', async () => {
    const res = await api().get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'route_not_found',
        message: 'المسار غير موجود: GET /api/v1/nope',
        details: [],
      },
    });
  });

  test('the same error in English', async () => {
    const res = await api().get('/api/v1/nope?x=1').set(EN);
    expect(res.body.error.message).toBe('Route not found: GET /api/v1/nope');
    expect(res.headers['content-language']).toBe('en');
    expect(res.headers.vary).toMatch(/Accept-Language/i);
  });

  test('language comes from the header only: ar-EG, fr (unsupported), q-values', async () => {
    const cases = [
      ['ar-EG,ar;q=0.9', 'المسار غير موجود: GET /api/v1/x'],
      ['fr', 'المسار غير موجود: GET /api/v1/x'],
      ['en-US,en;q=0.8,ar;q=0.5', 'Route not found: GET /api/v1/x'],
    ];
    for (const [header, message] of cases) {
      const res = await api().get('/api/v1/x').set('Accept-Language', header);
      expect(res.body.error.message).toBe(message);
    }
  });

  test('broken JSON: 400 invalid_json (localized even though parsing failed first)', async () => {
    const res = await api()
      .post('/api/v1/auth/login')
      .set(EN)
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'invalid_json',
      message: 'Invalid JSON body',
      details: [],
    });
  });

  test('body over 1 MB: 413 payload_too_large', async () => {
    const res = await api()
      .post('/api/v1/auth/login')
      .set(EN)
      .send({ email: 'a@example.com', password: 'x'.repeat(1_200_000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('payload_too_large');
  });

  test('validation failure lists every wrong field with code and message', async () => {
    const res = await api().post('/api/v1/auth/login').set(EN).send({});
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('validation_failed');
    expect(res.body.error.message).toBe('Some of the data is invalid');
    expect(res.body.error.details).toEqual([
      { field: 'email', code: 'email_invalid', message: 'A valid email is required' },
      { field: 'password', code: 'field_required', message: 'This field is required' },
    ]);
  });
});

describe('401 only for a missing, wrong or expired access token', () => {
  test.each([
    ['no header', {}],
    ['not a bearer token', { Authorization: 'Basic abc' }],
    ['garbage', { Authorization: 'Bearer not.a.token' }],
  ])('%s', async (_name, headers) => {
    const res = await api().get('/api/v1/profile').set(headers);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('unauthorized');
  });

  test('expired token', async () => {
    const token = jwt.sign({}, process.env.JWT_ACCESS_SECRET, {
      subject: '665f1c2ab3c4d5e6f7a8b9c0',
      expiresIn: -10,
    });
    expect((await api().get('/api/v1/profile').set(bearer(token))).status).toBe(401);
  });

  test('signed with another secret, or with another algorithm', async () => {
    const wrongSecret = jwt.sign({}, 'another-secret-another-secret-12345', { subject: 'x' });
    const none = jwt.sign({}, '', { subject: 'x', algorithm: 'none' });
    for (const token of [wrongSecret, none]) {
      expect((await api().get('/api/v1/profile').set(bearer(token))).status).toBe(401);
    }
  });

  test('a valid token of a deleted account is 401, not 500', async () => {
    const token = jwt.sign({ role: 'user' }, process.env.JWT_ACCESS_SECRET, {
      subject: '665f1c2ab3c4d5e6f7a8b9c0',
      expiresIn: 600,
    });
    const res = await api().get('/api/v1/profile').set(bearer(token));
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('unauthorized');
  });
});

describe('features that are designed but not built: 501 at the documented path', () => {
  test.each([
    ['POST', '/api/v1/detections'],
    ['GET', '/api/v1/chat/conversations'],
    ['POST', '/api/v1/recommendations'],
    ['GET', '/api/v1/user-plants/665f1c2ab3c4d5e6f7a8b9c0/growth'],
  ])('%s %s', async (method, path) => {
    const user = await registerUser();
    const res = await api()[method.toLowerCase()](path).set(user.auth).set(EN);
    expect(res.status).toBe(501);
    expect(res.body.error.code).toBe('not_implemented');
    expect(res.body.error.message).toMatch(/is not implemented yet$/);
    // and they need a token like everything else
    expect((await api()[method.toLowerCase()](path)).status).toBe(401);
  });
});

describe('health', () => {
  test('is public', async () => {
    const res = await api().get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'up' });
  });
});
