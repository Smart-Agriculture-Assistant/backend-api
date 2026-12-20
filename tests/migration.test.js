import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { api, stubExternals } from './helpers/app.js';
import { startDb, stopDb } from './helpers/db.js';
import { syncIndexes } from '../src/config/db.js';
import { User } from '../src/modules/auth/user.model.js';

// A database created by the OLD code: users must have an email (plain unique index) and a
// free-form `profile` object. The new code allows users without an email.
beforeAll(async () => {
  await startDb();
  stubExternals();
  const users = mongoose.connection.collection('users');
  await users.createIndex({ email: 1 }, { unique: true }); // the old index, named email_1
  await users.insertOne({
    name: 'Old User',
    email: 'old@example.com',
    passwordHash: await bcrypt.hash('password123', 4),
    profile: { experience: 'beginner' },
    createdAt: new Date(),
    updatedAt: new Date(),
  });
});
afterAll(stopDb);

describe('upgrading an existing database', () => {
  test('before syncing indexes, only one user without an email could exist', async () => {
    await User.collection.insertOne({ name: 'a', createdAt: new Date() });
    await expect(User.collection.insertOne({ name: 'b', createdAt: new Date() })).rejects.toThrow(
      /E11000/,
    );
    await User.collection.deleteMany({ email: { $exists: false } });
  });

  test('syncIndexes drops the old index and builds the new ones; old users keep working', async () => {
    await syncIndexes();
    const names = (await User.collection.indexes()).map((i) => i.name);
    expect(names).toEqual(
      expect.arrayContaining(['email_unique', 'phone_unique', 'googleId_unique']),
    );
    expect(names).not.toContain('email_1');

    // guests (no email) can now coexist
    await api().post('/api/v1/auth/guest').expect(201);
    await api().post('/api/v1/auth/guest').expect(201);

    // the old account still signs in and has the new profile fields as null
    const login = await api()
      .post('/api/v1/auth/login')
      .send({ email: 'old@example.com', password: 'password123' });
    expect(login.status).toBe(200);
    expect(login.body.user).toMatchObject({
      name: 'Old User',
      isGuest: false,
      role: 'user',
      governorate: null,
    });
    expect(login.body.user.profile).toBeUndefined();
  });

  test('a duplicate email is still refused after the change', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'x', email: 'old@example.com', password: 'password123' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('email_taken');
  });
});
