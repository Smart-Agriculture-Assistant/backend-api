import { connectDb, disconnectDb } from '../config/db.js';
import { seedCatalog } from '../modules/plants/plants.seed.js';

await connectDb();
const added = await seedCatalog();
console.info(`Plant catalog seeded: ${added} new plant(s) added (existing rows are never changed)`);
await disconnectDb();
