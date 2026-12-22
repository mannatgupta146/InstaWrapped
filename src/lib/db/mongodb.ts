import { MongoClient, type Db } from "mongodb";

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
  var _mongoRetryAfter: number | undefined;
}

export async function getMongoDb(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  if (
    globalThis._mongoRetryAfter &&
    Date.now() < globalThis._mongoRetryAfter
  ) {
    return null;
  }

  try {
    if (!globalThis._mongoClientPromise) {
      const client = new MongoClient(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 1500,
      });
      globalThis._mongoClientPromise = client.connect();
    }

    const connected = await globalThis._mongoClientPromise;
    globalThis._mongoRetryAfter = undefined;
    return connected.db("instawrapped");
  } catch {
    globalThis._mongoClientPromise = undefined;
    globalThis._mongoRetryAfter = Date.now() + 60_000;
    return null;
  }
}
