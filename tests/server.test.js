import { spawn } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import mongoose from 'mongoose';
import { getTestDb, startDb, stopDb } from './helpers/db.js';

// Starts the real server process (src/server.js), the way Render does.
beforeAll(startDb);
afterAll(stopDb);

function startServer(env) {
  const child = spawn(process.execPath, ['src/server.js'], {
    env: { ...process.env, NODE_ENV: 'development', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (d) => (output += d));
  child.stderr.on('data', (d) => (output += d));
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`server did not start:\n${output}`)), 20000);
    const check = setInterval(() => {
      if (output.includes('API listening')) {
        clearTimeout(timer);
        clearInterval(check);
        resolve(output);
      }
    }, 100);
    child.on('exit', (code) => reject(new Error(`server exited (${code}):\n${output}`)));
  });
  return { child, ready };
}

describe('server.js', () => {
  test('listens on the PORT it is given (the old code always used 3000)', async () => {
    const { uri, dbName } = getTestDb();
    const port = 39390 + Math.floor(Math.random() * 500);
    const { child, ready } = startServer({
      PORT: String(port),
      MONGODB_URI: `${uri.replace(/\/$/, '')}/${dbName}`,
      JWT_ACCESS_SECRET: 'a-secret-that-is-long-enough-for-hs256',
    });
    try {
      const output = await ready;
      expect(output).toContain(`API listening on port ${port}`);
      const res = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
      expect(res.status).toBe(200);
      expect((await res.json()).db).toBe('up');
      // the catalog is seeded on start
      expect(await mongoose.connection.collection('plants').countDocuments()).toBe(4);
    } finally {
      child.kill('SIGTERM');
    }
  });
});
