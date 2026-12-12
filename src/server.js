import app from './app.js';
import { env } from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';

await connectDb();

const server = app.listen(env.port, () => {
  console.info(`API listening on port ${env.port} (${env.nodeEnv})`);
});

async function shutdown(signal) {
  console.info(`${signal} received, shutting down`);
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
