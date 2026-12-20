import { connectDb, disconnectDb, syncIndexes } from '../config/db.js';
import '../modules/index.js'; // loads every model

await connectDb();
await syncIndexes();
console.info('Indexes are in sync with the schemas');
await disconnectDb();
