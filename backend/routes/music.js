const express = require('express')
const router = express.Router()
const MoodLog = require('../models/MoodLog')
const Favorite = require('../models/Favorite')
const { protect } = require('../middleware/auth')

// Seed music track definitions
const MOCK_SONGS = [
  { _id: '1', title: 'Summer Chillout Breeze', artist: 'Lofi Dreamer', duration: '2:45', mood: 'Relaxed', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { _id: '2', title: 'Cybernetic Neon Sparks', artist: 'Synthwave Engine', duration: '3:12', mood: 'Energetic', cover: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { _id: '3', title: 'Acoustic Raindrops', artist: 'Mellow Vibe', duration: '3:01', mood: 'Sad', cover: 'https://images.unsplash.com/photo-1486591978090-58e619d37fe7?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
  { _id: '4', title: 'Upbeat Funk Groove', artist: 'Brass Collective', duration: '2:56', mood: 'Happy', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { _id: '5', title: 'Starlight Meditation', artist: 'Ambient Guru', duration: '4:20', mood: 'Relaxed', cover: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
  { _id: '6', title: 'Adrenaline Overdrive', artist: 'Retro Future', duration: '3:35', mood: 'Energetic', cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' },
]

// Get all songs
router.get('/songs', (req, res) => {
  res.json(MOCK_SONGS)
})

// Search songs
router.get('/search', (req, res) => {
  const { q } = req.query
  if (!q) return res.json(MOCK_SONGS)
  const filtered = MOCK_SONGS.filter(s =>
    s.title.toLowerCase().includes(q.toLowerCase()) ||
    s.artist.toLowerCase().includes(q.toLowerCase())
  )
  res.json(filtered)
})

// Recommend songs based on mood and weather
router.post('/recommend', protect, async (req, res) => {
  try {
    const { mood, weather } = req.body
    let filtered = MOCK_SONGS.filter(s => s.mood.toLowerCase() === mood.toLowerCase())
    if (filtered.length === 0) {
      filtered = MOCK_SONGS // fallback to all
    }
    res.json(filtered)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// Log current detected mood
router.post('/moods/log', protect, async (req, res) => {
  try {
    const { mood, weather, heartRate } = req.body
    const log = await MoodLog.create({
      user: req.user._id,
      mood,
      weather,
      heartRate
    })
    res.status(201).json(log)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// Get mood logs history
router.get('/moods/history', protect, async (req, res) => {
  try {
    const history = await MoodLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10)
    res.json(history)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// Get Favorites
router.get('/favorites', protect, async (req, res) => {
  try {
    const favs = await Favorite.find({ user: req.user._id })
    const favSongIds = favs.map(f => f.songId)
    const favoriteSongs = MOCK_SONGS.filter(s => favSongIds.includes(s._id))
    res.json(favoriteSongs)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// Toggle Favorite
router.post('/favorites/toggle', protect, async (req, res) => {
  try {
    const { songId } = req.body
    const existing = await Favorite.findOne({ user: req.user._id, songId })
    if (existing) {
      await existing.deleteOne()
      res.json({ liked: false, message: 'Removed from favorites' })
    } else {
      await Favorite.create({ user: req.user._id, songId })
      res.json({ liked: true, message: 'Added to favorites' })
    }
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router
