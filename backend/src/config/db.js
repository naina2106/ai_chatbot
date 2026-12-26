const mongoose = require('mongoose');
const env = require('./env');

let dbMode = 'memory';

async function connectDatabase() {
  if (!env.mongoUri) {
    if (env.useInMemoryFallback) {
      dbMode = 'memory';
      console.log('[DB] MONGODB_URI not set — running with in-memory data store (demo mode).');
      return { mode: dbMode };
    }
    throw new Error('MONGODB_URI is required when USE_IN_MEMORY_FALLBACK=false');
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 3000,
      autoIndex: true,
    });
    dbMode = 'mongodb';
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
    return { mode: dbMode };
  } catch (error) {
    if (env.useInMemoryFallback) {
      dbMode = 'memory';
      console.warn(
        `[DB] Could not connect to MongoDB (${error.message}). Falling back to in-memory store.`
      );
      return { mode: dbMode };
    }
    throw error;
  }
}

function getDbMode() {
  return dbMode;
}

function isMongoActive() {
  return dbMode === 'mongodb' && mongoose.connection.readyState === 1;
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDatabase,
  getDbMode,
  isMongoActive,
  disconnectDatabase,
};
