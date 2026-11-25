const mongoose = require('mongoose');

const cache = global.mongooseCache || (global.mongooseCache = { conn: null, promise: null });

const connectDB = async () => {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    cache.promise = mongoose.connect(process.env.MONGO_URI).then((m) => m);
  }

  cache.conn = await cache.promise;
  console.log('MongoDB connected');
  return cache.conn;
};

module.exports = connectDB;
