const express = require('express')
const router = express.Router()
const Language = require('../models/Language')
const Genre = require('../models/Genre')
const Mood = require('../models/Mood')
const Artist = require('../models/Artist')
const Album = require('../models/Album')

// GET /api/metadata/languages or /api/languages
router.get('/languages', async (req, res) => {
  try {
    let list = await Language.find({ is_active: true })
    if (list.length === 0) {
      list = [
        { language_id: 'telugu', language_name: 'Telugu', language_code: 'te', is_active: true },
        { language_id: 'hindi', language_name: 'Hindi', language_code: 'hi', is_active: true },
        { language_id: 'tamil', language_name: 'Tamil', language_code: 'ta', is_active: true },
        { language_id: 'english', language_name: 'English', language_code: 'en', is_active: true },
        { language_id: 'punjabi', language_name: 'Punjabi', language_code: 'pa', is_active: true },
        { language_id: 'malayalam', language_name: 'Malayalam', language_code: 'ml', is_active: true },
        { language_id: 'kannada', language_name: 'Kannada', language_code: 'kn', is_active: true },
        { language_id: 'korean', language_name: 'Korean', language_code: 'ko', is_active: true },
        { language_id: 'spanish', language_name: 'Spanish', language_code: 'es', is_active: true }
      ]
    }
    res.json(list)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/metadata/genres or /api/genres
router.get('/genres', async (req, res) => {
  try {
    let list = await Genre.find({ is_active: true })
    if (list.length === 0) {
      const names = ['Pop', 'Rock', 'Hip-Hop', 'Rap', 'Classical', 'Indie', 'Folk', 'Jazz', 'Blues', 'Electronic', 'EDM', 'Dance', 'Devotional', 'Melody', 'Romantic', 'Soundtrack', 'Lo-fi', 'Metal', 'Country', 'Reggae', 'R&B', 'Instrumental']
      list = names.map(n => ({ genre_id: n.toLowerCase().replace(/\s+/g, '-'), genre_name: n, is_active: true }))
    }
    res.json(list)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/metadata/moods or /api/moods
router.get('/moods', async (req, res) => {
  try {
    let list = await Mood.find({ is_active: true })
    if (list.length === 0) {
      const names = ['Happy', 'Sad', 'Romantic', 'Calm', 'Relaxed', 'Energetic', 'Excited', 'Angry', 'Motivational', 'Focus', 'Sleep', 'Party', 'Nostalgic', 'Peaceful', 'Emotional']
      list = names.map(n => ({ mood_id: n.toLowerCase(), mood_name: n, is_active: true }))
    }
    res.json(list)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/metadata/artists or /api/artists
router.get('/artists', async (req, res) => {
  try {
    const list = await Artist.find().sort({ name: 1 })
    res.json(list)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/metadata/albums or /api/albums
router.get('/albums', async (req, res) => {
  try {
    const list = await Album.find().populate('artist_id').sort({ title: 1 })
    res.json(list)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/metadata/industries or /api/industries
router.get('/industries', async (req, res) => {
  try {
    const list = [
      { id: 'tollywood', name: 'Tollywood / Telugu', region: 'India' },
      { id: 'bollywood', name: 'Bollywood / Hindi', region: 'India' },
      { id: 'kollywood', name: 'Kollywood / Tamil', region: 'India' },
      { id: 'mollywood', name: 'Mollywood / Malayalam', region: 'India' },
      { id: 'sandalwood', name: 'Sandalwood / Kannada', region: 'India' },
      { id: 'punjabi', name: 'Punjabi Music', region: 'India' },
      { id: 'bengali', name: 'Bengali Music', region: 'India' },
      { id: 'marathi', name: 'Marathi Music', region: 'India' },
      { id: 'hollywood', name: 'Hollywood / English', region: 'International' },
      { id: 'k-pop', name: 'K-Pop', region: 'International' },
      { id: 'j-pop', name: 'J-Pop', region: 'International' },
      { id: 'c-pop', name: 'C-Pop', region: 'International' },
      { id: 'latin', name: 'Latin Music', region: 'International' }
    ]
    res.json(list)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router
