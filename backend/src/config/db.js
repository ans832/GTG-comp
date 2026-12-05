
const dns = require('node:dns');
const mongoose = require('mongoose');
const env = require('./env');

// Use public DNS resolvers for MongoDB Atlas SRV lookups.
// This avoids the failing local DNS resolver (127.0.0.1).
dns.setServers(['1.1.1.1', '8.8.8.8']);

/**
 * Connect to MongoDB Atlas using Mongoose 9.
 * Fails fast if connection cannot be established.
 */
async function connectDB(uriOverride, dbNameOverride) {
  const uri = uriOverride || env.MONGODB_URI;
  const dbName = dbNameOverride || env.DB_NAME;

  if (!uri || (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://'))) {
    throw new Error('Invalid MONGODB_URI: must start with mongodb:// or mongodb+srv://');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB runtime error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    if (env.NODE_ENV !== 'test') {
      console.warn('MongoDB disconnected');
    }
  });

  const conn = await mongoose.connect(uri, {
    dbName,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  if (env.NODE_ENV !== 'test') {
    console.log(
      `MongoDB connected: ${conn.connection.host} (db: ${conn.connection.name})`
    );
  }

  return conn;
}

/**
 * Gracefully close the MongoDB connection.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();

    if (env.NODE_ENV !== 'test') {
      console.log('MongoDB connection closed gracefully.');
    }
  }
}

module.exports = {
  connectDB,
  disconnectDB,
};
