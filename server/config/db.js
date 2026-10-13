const mongoose = require('mongoose');

let mongodInstance = null;

/**
 * Connect to MongoDB.
 * Returns: false if connected to a real MongoDB instance,
 *          true  if fallback to in-memory MongoDB was used (dev/test only).
 */
const connectDB = async () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const mongoUri = process.env.MONGO_URI || (isProduction ? null : 'mongodb://127.0.0.1:27017/medicare');

  if (isProduction && !process.env.MONGO_URI) {
    console.error('❌ FATAL: MONGO_URI environment variable is required in production.');
    process.exit(1);
  }

  // Attempt real MongoDB connection
  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return false;
  } catch (error) {
    if (isProduction) {
      console.error(`❌ FATAL: Production MongoDB connection failed: ${error.message}`);
      process.exit(1);
    }
    console.warn(`Standard MongoDB connection failed (${error.message}).`);
  }

  // Memory server fallback: ONLY permitted in non-production environments
  const allowMemoryDB = process.env.ALLOW_MEMORY_DB !== 'false';
  if (!allowMemoryDB) {
    console.error('❌ In-memory MongoDB fallback is disabled (ALLOW_MEMORY_DB=false). Halting startup.');
    process.exit(1);
  }

  try {
    console.log('Starting MongoDB Memory Server as development fallback...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongodInstance = await MongoMemoryServer.create({
      instance: { startupTimeout: 60000 }
    });
    const memoryUri = mongodInstance.getUri();
    await mongoose.connect(memoryUri);
    console.log(`✅ In-Memory MongoDB connected: ${memoryUri}`);
    console.log('   ℹ️  Data will NOT persist after server restart.');
    return true;
  } catch (memError) {
    console.error(`❌ Failed to start MongoDB Memory Server: ${memError.message}`);
    process.exit(1);
  }
};

const closeDB = async () => {
  try {
    await mongoose.connection.close();
    if (mongodInstance) {
      await mongodInstance.stop();
    }
  } catch (err) {
    console.error('Error closing database connection:', err.message);
  }
};

module.exports = connectDB;
module.exports.closeDB = closeDB;

