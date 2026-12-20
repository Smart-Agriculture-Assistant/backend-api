import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer;
let currentUri;
let currentDbName;

export const getTestDb = () => ({ uri: currentUri, dbName: currentDbName });

// Uses TEST_MONGODB_URI when set (any real MongoDB), otherwise starts mongodb-memory-server
// (downloads a MongoDB binary the first time). Every test file gets its own database.
export async function startDb() {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  const dbName = `test_${process.pid}_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  currentUri = uri;
  currentDbName = dbName;
  await mongoose.connect(uri, { dbName });
  // Build the indexes now: the tests rely on unique and partial indexes.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export async function clearDb() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export async function stopDb() {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
