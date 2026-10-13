const mongoose = require('mongoose');

let mongodInstance = null;
let cachedPromise = null;
let isMemoryDB = false;

/**
 * Connect to MongoDB with connection caching and concurrency protection for serverless & long-running runtimes.
 * Returns: false if connected to a real MongoDB instance,
 *          true  if fallback to in-memory MongoDB was used (dev/test only).
 */
const connectDB = async () => {
  // 1. If connection is already open and ready, reuse it immediately
  if (mongoose.connection.readyState === 1) {
    return isMemoryDB;
  }

  // 2. If a connection attempt is in progress, reuse the existing promise to avoid race conditions
  if (cachedPromise) {
    return cachedPromise;
  }

  cachedPromise = (async () => {
    const isProduction = process.env.NODE_ENV === 'production';
    const mongoUri = process.env.MONGO_URI || (isProduction ? null : 'mongodb://127.0.0.1:27017/medicare');

    if (isProduction && !process.env.MONGO_URI) {
      const err = new Error('MONGO_URI environment variable is required in production.');
      console.error('❌ FATAL: MONGO_URI environment variable is required in production.');
      throw err;
    }

    // Attempt real MongoDB connection
    try {
      const conn = await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10,
        socketTimeoutMS: 45000
      });
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      isMemoryDB = false;
      return false;
    } catch (error) {
      if (isProduction) {
        console.error(`❌ FATAL: Production MongoDB connection failed: ${error.message}`);
        throw new Error(`Production MongoDB connection failed: ${error.message}`);
      }
      console.warn(`Standard MongoDB connection failed (${error.message}).`);
    }

    // Memory server fallback: ONLY permitted in non-production environments
    const allowMemoryDB = process.env.ALLOW_MEMORY_DB !== 'false';
    if (!allowMemoryDB) {
      const memErr = new Error('In-memory MongoDB fallback is disabled (ALLOW_MEMORY_DB=false). Halting startup.');
      console.error(`❌ ${memErr.message}`);
      throw memErr;
    }

    try {
      console.log('Starting MongoDB Memory Server as development fallback...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      if (!mongodInstance) {
        mongodInstance = await MongoMemoryServer.create({
          instance: { startupTimeout: 60000 }
        });
      }
      const memoryUri = mongodInstance.getUri();
      await mongoose.connect(memoryUri);
      console.log(`✅ In-Memory MongoDB connected: ${memoryUri}`);
      console.log('   ℹ️  Data will NOT persist after server restart.');
      isMemoryDB = true;
      return true;
    } catch (memError) {
      console.error(`❌ Failed to start MongoDB Memory Server: ${memError.message}`);
      throw memError;
    }
  })();

  try {
    const result = await cachedPromise;
    return result;
  } catch (err) {
    // Reset cachedPromise on error so subsequent requests can attempt to reconnect
    cachedPromise = null;
    throw err;
  }
};

const closeDB = async () => {
  try {
    cachedPromise = null;
    isMemoryDB = false;
    await mongoose.connection.close();
    if (mongodInstance) {
      await mongodInstance.stop();
      mongodInstance = null;
    }
  } catch (err) {
    console.error('Error closing database connection:', err.message);
  }
};

const resetConnectionCache = () => {
  cachedPromise = null;
};

mongoose.connection.on('disconnected', resetConnectionCache);
mongoose.connection.on('close', resetConnectionCache);
mongoose.connection.on('error', () => {
  resetConnectionCache();
});

connectDB.closeDB = closeDB;
connectDB.resetCache = resetConnectionCache;
connectDB.getConnectionState = () => mongoose.connection.readyState;
connectDB.isMemory = () => isMemoryDB;

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.closeDB = closeDB;

