import app from './app.js';
import { env } from './config/env.js';
import { connectDb, disconnectDb, syncIndexes } from './config/db.js';
import { seedCatalog } from './modules/plants/plants.seed.js';

await connectDb();
if (env.syncIndexesOnStart) await syncIndexes();
const added = await seedCatalog();
if (added > 0) console.info(`Plant catalog: added ${added} plant(s)`);

if (env.isProduction && env.corsOrigins.length === 0) {
  console.warn('CORS_ORIGINS is empty: browsers from any website can call this API.');
}
if (env.isProduction && env.otp.testPhones.length > 0) {
  console.warn(
    'OTP_TEST_PHONES is set: those numbers sign in with a fixed code. Remove it for launch.',
  );
}

// The port comes from the environment (Render sets PORT). Binding to 0.0.0.0 is required there.
const server = app.listen(env.port, '0.0.0.0', () => {
  console.info(`API listening on port ${env.port} (${env.nodeEnv})`);
});

async function shutdown(signal) {
  console.info(`${signal} received, shutting down`);
  setTimeout(() => process.exit(1), 10_000).unref(); // do not hang on open connections
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));
