import { MongoClient, type Db } from "mongodb";

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

export async function getMongoDb(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  try {
    if (!globalThis._mongoClientPromise) {
      const client = new MongoClient(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 4000,
      });
      globalThis._mongoClientPromise = client.connect();
    }

    const connected = await globalThis._mongoClientPromise;
    return connected.db("instawrapped");
  } catch {
    globalThis._mongoClientPromise = undefined;
    return null;
  }
}
