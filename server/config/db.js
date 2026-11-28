/**
 * @module DatabaseConfig
 * @author Developer 2 (Backend & Database Engineer)
 * @description Connects Mongoose to MongoDB Atlas (or ephemeral MongoMemoryServer in local dev when MONGODB_URI is unset).
 */
import mongoose from 'mongoose';

let memoryServer = null;
let usingMemoryDb = false;

export function isUsingMemoryDb() {
  return usingMemoryDb;
}

export async function connectDB(uriOverride) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const configuredUri = (uriOverride ?? process.env.MONGODB_URI ?? '').trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri, {
      serverSelectionTimeoutMS: 8000,
    });
    usingMemoryDb = false;
    return mongoose.connection;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI is required in production environment');
  }

  // Local dev fallback when MongoDB Atlas URI is not yet configured
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri('cinder');
  await mongoose.connect(memUri);
  usingMemoryDb = true;
  console.warn('[DB] MONGODB_URI not set — running on local mongodb-memory-server instance');
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
    usingMemoryDb = false;
  }
}
