import { Db, MongoClient } from "mongodb";

const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/nuvertos";

// Reused across hot reloads in development.
const globalForMongo = globalThis as unknown as { nuvertosMongo?: Promise<Db> };

async function connect() {
  const client = new MongoClient(URI, { serverSelectionTimeoutMS: 4000, ignoreUndefined: true });
  await client.connect();
  const db = client.db();
  await db.collection("users").createIndex({ email: 1 }, { unique: true });
  await db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  return db;
}

export function getDb() {
  if (!globalForMongo.nuvertosMongo) {
    globalForMongo.nuvertosMongo = connect().catch((error) => {
      globalForMongo.nuvertosMongo = undefined;
      throw error;
    });
  }
  return globalForMongo.nuvertosMongo;
}
