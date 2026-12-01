import mongoose from 'mongoose';

function getMongoUri() {
  return process.env.MONGO_URI || process.env.MONGODB_URI || '';
}

function getReadOnlyUri() {
  return process.env.MONGODB_READONLY_URI || '';
}

/* ------------------------------------------------------------------ */
/* 1. Main app connection (Atlas-ready pooling & error handling)       */
/* ------------------------------------------------------------------ */

let cached = global._mongoose;
if (!cached) {
  cached = global._mongoose = { conn: null, promise: null };
}

export async function dbConnect() {
  if (cached.conn) return cached.conn;

  const uri = getMongoUri();
  if (!uri) {
    throw new Error('Missing MONGO_URI environment variable in .env');
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 45000,
      })
      .then((m) => m)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export async function verifyDbConnection() {
  const conn = await dbConnect();
  await conn.connection.db.admin().ping();
  return conn;
}

/* ------------------------------------------------------------------ */
/* 2. Read-only connection for the AI cofounder                        */
/* ------------------------------------------------------------------ */

let cachedRO = global._mongooseReadOnly;
if (!cachedRO) {
  cachedRO = global._mongooseReadOnly = { conn: null, promise: null };
}

export async function dbConnectReadOnly() {
  if (cachedRO.conn) return cachedRO.conn;

  const roUri = getReadOnlyUri();
  if (!roUri) {
    throw new Error('Missing MONGODB_READONLY_URI in .env - create a read-only DB user for the AI cofounder');
  }

  if (!cachedRO.promise) {
    cachedRO.promise = mongoose
      .createConnection(roUri, {
        bufferCommands: false,
        maxPoolSize: 2,
        serverSelectionTimeoutMS: 8000,
      })
      .asPromise()
      .catch((err) => {
        cachedRO.promise = null;
        throw err;
      });
  }

  cachedRO.conn = await cachedRO.promise;
  return cachedRO.conn;
}

export async function getReadOnlyDb() {
  const conn = await dbConnectReadOnly();
  return conn.db;
}
