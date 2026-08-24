const mongoose = require('mongoose')

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/moodmusic_db'
  try {
    const conn = await mongoose.connect(uri)
    console.log(`MongoDB Connected (MoodMusic): ${conn.connection.host}`)
  } catch (err) {
    console.error(`🚨 MongoDB Connection Error: ${err.message}`)
    console.error('Please verify that MongoDB is running and MONGODB_URI is properly set in your backend/.env file.')
    process.exit(1)
  }
}

module.exports = connectDB
