const multer = require('multer')
const path = require('path')
const fs = require('fs')

// Define absolute path to backend uploads directory
const UPLOADS_DIR = path.join(__dirname, '../uploads')

// Ensure directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true })
}

// Configure storage options
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR)
  },
  filename: (req, file, cb) => {
    // Clean spaces and special characters from filename, append timestamp prefix
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')
    cb(null, `${Date.now()}-${cleanName}`)
  }
})

// Configure type filters
const fileFilter = (req, file, cb) => {
  const allowedAudio = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/flac', 'audio/x-wav', 'audio/x-flac']
  const allowedImages = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

  if (allowedAudio.includes(file.mimetype) || allowedImages.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}. Only standard audio (MP3, WAV, FLAC) and image (JPG, PNG, WEBP) formats are allowed.`), false)
  }
}

// Configure multer instance
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 30 * 1024 * 1024 // 30 MB max file size limit
  }
})

module.exports = upload
