const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const path = require('path')
const connectDB = require('./config/db')
// Load environment variables reliably from backend/.env and project root .env
dotenv.config({ path: path.join(__dirname, '.env') })
dotenv.config({ path: path.join(__dirname, '../.env') })

const app = express()

// ========================
// 🔐 ENVIRONMENT VALIDATION
// ========================
const missingEnv = []
if (!process.env.JWT_SECRET) {
  missingEnv.push('JWT_SECRET')
}
if (!process.env.MONGODB_URI && !process.env.MONGO_URI) {
  missingEnv.push('MONGODB_URI / MONGO_URI')
}
if (missingEnv.length > 0) {
  console.error(`\n🚨 CRITICAL CONFIG ERROR: Missing required environment variable(s): ${missingEnv.join(', ')}`)
  console.error('Please configure these in your backend/.env file before starting the server.\n')
  if (process.env.NODE_ENV === 'production') {
    process.exit(1)
  }
}

// ========================
// 🔥 CORE MIDDLEWARE & CORS
// ========================
const allowedDomainsEnv = process.env.ALLOWED_DOMAINS ? process.env.ALLOWED_DOMAINS.split(',').map(d => d.trim()) : []
const defaultAllowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:5173',
  process.env.APP_URL
].filter(Boolean)

const isAllowedOrigin = (origin) => {
  if (!origin) return true // Mobile apps, Postman, same-origin
  if (defaultAllowedOrigins.includes(origin)) return true
  if (allowedDomainsEnv.some(domain => origin === domain || origin.endsWith('.' + domain))) return true
  // Allow Localhost and LAN/Private IP addresses (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
  if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(origin)) {
    return true
  }
  return false
}

app.use(cors({
  origin: (origin, callback) => {
    if (process.env.NODE_ENV !== 'production' || isAllowedOrigin(origin)) {
      callback(null, true)
    } else {
      callback(new Error(`CORS blocked for origin: ${origin}`))
    }
  },
  credentials: true
}))

// ✅ IMPORTANT: parse JSON + form data (increased payload limits for batch ingestion)
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ limit: '50mb', extended: true }))

// ========================
// 🔌 DATABASE CONNECTION
// ========================
connectDB()

// Serve static uploads folder
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// ========================
// 📦 API ROUTES
// ========================
app.use('/api/auth', require('./routes/auth'))
app.use('/api/music', require('./routes/music'))
app.use('/api/songs', require('./routes/music')) // Alias /api/songs to music routes
app.use('/api/users', require('./routes/users'))
app.use('/api', require('./routes/metadata'))     // Mount languages, genres, moods, artists, albums, industries lookup endpoints

// ========================
// 🧪 API ROOT & HEALTH CHECK
// ========================
app.get(['/api', '/api/'], (req, res) => {
  res.json({
    success: true,
    name: 'MoodMusic AI Backend API',
    status: 'online',
    version: '1.0.0',
    message: 'Welcome to MoodMusic AI REST API 🎵',
    endpoints: {
      health: 'GET /api/health',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        profile: 'GET /api/auth/profile'
      },
      music: {
        recommendations: 'GET /api/music/recommendations',
        songs: 'GET /api/music/songs',
        stream: 'GET /api/music/stream/:id',
        resolvePlayback: 'POST /api/music/resolve-playback'
      },
      users: {
        favorites: 'GET /api/users/favorites',
        playlists: 'GET /api/users/playlists'
      },
      metadata: {
        languages: 'GET /api/languages',
        genres: 'GET /api/genres',
        moods: 'GET /api/moods',
        artists: 'GET /api/artists',
        albums: 'GET /api/albums',
        industries: 'GET /api/industries'
      }
    }
  })
})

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

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 MoodMusic Server running on port ${PORT}`)
    console.log(`📡 API: http://localhost:${PORT}/api`)
  })
}

module.exports = app