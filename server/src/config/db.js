const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the given URI (defaults to process.env.MONGODB_URI).
 * Throws a descriptive error if the URI is missing or the connection fails,
 * so the caller can decide how to exit.
 */
async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Copy server/.env.example to server/.env and set MONGODB_URI.'
    );
  }

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB connection error: ${err.message}`);
  });
  mongoose.connection.on('disconnected', () => {
    if (process.env.NODE_ENV !== 'test') console.warn('MongoDB disconnected');
  });

  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    if (process.env.NODE_ENV !== 'test') {
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    }
    return conn;
  } catch (err) {
    throw new Error(`Failed to connect to MongoDB: ${err.message}`);
  }
}

async function disconnectDB() {
  await mongoose.connection.close();
}

module.exports = { connectDB, disconnectDB };
