const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const path = require('path')
const connectDB = require('./config/db')

dotenv.config()

const app = express()

// ========================
// 🔥 CORE MIDDLEWARE
// ========================
app.use(cors({
  origin: '*', // you can lock this later to frontend URL
  credentials: true
}))

// ✅ IMPORTANT: parse JSON + form data
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// ========================
// 🔌 DATABASE CONNECTION
// ========================
connectDB()

// ========================
// 📦 API ROUTES
// ========================
app.use('/api/auth', require('./routes/auth'))
app.use('/api/music', require('./routes/music'))
app.use('/api/users', require('./routes/users'))

// ========================
// 🧪 HEALTH CHECK ROUTE
// ========================
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'MoodMusic AI Backend is running 🚀'
  })
})

// ========================
// 🌐 FRONTEND SERVE (PRODUCTION)
// ========================
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../dist')

  app.use(express.static(distPath))

  app.get('*', (req, res) => {
    res.sendFile(path.resolve(distPath, 'index.html'))
  })
} else {
  app.get('/', (req, res) => {
    res.send('🎵 MoodMusic AI Backend API is running...')
  })
}

// ========================
// ❌ GLOBAL ERROR HANDLER
// ========================
app.use((err, req, res, next) => {
  console.error('🔥 SERVER ERROR:', err)

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack
  })
})

// ========================
// 🚀 START SERVER
// ========================
const PORT = process.env.PORT || 5001

app.listen(PORT, () => {
  console.log(`🚀 MoodMusic Server running on port ${PORT}`)
  console.log(`📡 API: http://localhost:${PORT}/api`)
})