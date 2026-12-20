import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDb() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  console.info('MongoDB connected');
}

export async function disconnectDb() {
  await mongoose.disconnect();
}

// Makes the indexes in MongoDB match the schemas (drops old ones, creates new ones).
// Needed once after the user schema changed: email is no longer required, so the old
// non-partial unique index on email must go. Safe to run again.
export async function syncIndexes() {
  for (const model of Object.values(mongoose.models)) {
    try {
      await model.syncIndexes();
    } catch (err) {
      console.error(`Could not sync indexes for ${model.modelName}:`, err.message);
    }
  }
}
