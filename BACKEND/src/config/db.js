async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set');
  }

  const mongoose = require('mongoose');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
}

module.exports = connectDB;
