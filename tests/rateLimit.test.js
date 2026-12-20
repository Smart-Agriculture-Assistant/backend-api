import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import { api, stubExternals } from './helpers/app.js';
import { startDb, stopDb } from './helpers/db.js';

beforeAll(async () => {
  process.env.RATE_LIMIT_IN_TEST = '1'; // limits are off in the other test files
  await startDb();
  stubExternals();
});
afterAll(async () => {
  delete process.env.RATE_LIMIT_IN_TEST;
  await stopDb();
});

const login = (ip) =>
  api()
    .post('/api/v1/auth/login')
    .set('X-Forwarded-For', ip)
    .send({ email: 'nobody@example.com', password: 'password123' });

describe('rate limiting behind a proxy', () => {
  test('10 tries per 15 minutes per client, then 429 rate_limited; other clients are not affected', async () => {
    for (let i = 0; i < 10; i += 1) expect((await login('203.0.113.7')).status).toBe(401);
    const blocked = await login('203.0.113.7');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('rate_limited');
    expect(blocked.body.error.message).toBe('محاولات كثيرة، حاول مرة أخرى بعد قليل');
    // Without "trust proxy" all of these would share the proxy's IP and also be blocked.
    expect((await login('198.51.100.20')).status).toBe(401);
    expect((await login('198.51.100.21')).status).toBe(401);
  });

  test('guest creation is limited too', async () => {
    let last;
    for (let i = 0; i < 21; i += 1) {
      last = await api().post('/api/v1/auth/guest').set('X-Forwarded-For', '192.0.2.50');
    }
    expect(last.status).toBe(429);
  });
});
