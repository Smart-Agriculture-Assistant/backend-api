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
