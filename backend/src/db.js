import { MongoClient } from 'mongodb';

export async function connectDb(uri, dbName) {
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  await createIndexes(db);
  return { client, db };
}

async function createIndexes(db) {
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('doctors').createIndex({ userId: 1 }, { unique: true });

  // These two rules make double booking impossible, even if two requests
  // arrive at the same moment. Cancelled appointments do not count, so a
  // cancelled slot can be booked again.
  const onlyBooked = { unique: true, partialFilterExpression: { status: 'booked' } };
  await db.collection('appointments').createIndex({ doctorId: 1, date: 1, time: 1 }, onlyBooked);
  await db.collection('appointments').createIndex({ patientId: 1, date: 1, time: 1 }, onlyBooked);
}
