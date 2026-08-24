const express = require('express')
const router = express.Router()
const mongoose = require('mongoose')

const Song = require('../models/Song')
const MoodLog = require('../models/MoodLog')
const Favorite = require('../models/Favorite')
const Playlist = require('../models/Playlist')
const User = require('../models/User')
const History = require('../models/History')

const Language = require('../models/Language')
const Artist = require('../models/Artist')
const Genre = require('../models/Genre')
const Album = require('../models/Album')
const Mood = require('../models/Mood')

const { getRecommendations } = require('../services/recommendationEngine')
const { protect, admin, optionalProtect } = require('../middleware/auth')
const { getProvider } = require('../services/musicProviders/ProviderRegistry')
const { resolveSongPlayback } = require('../services/playbackResolver')
const { searchSongOnYouTube, buildSearchQuery } = require('../services/youtubeSearchService')

// Memory caches to improve import throughput
const langCache = {}
const artistCache = {}
const genreCache = {}
const albumCache = {}
const moodCache = {}

// Helper resolvers for import/CRUD operations
const resolveLanguage = async (name) => {
  if (!name) return null
  const key = name.trim().toLowerCase()
  if (langCache[key]) return langCache[key]
  
  let doc = await Language.findOne({ language_name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } })
  if (!doc) {
    const slug = key.replace(/\s+/g, '-')
    const code = slug.slice(0, 2)
    doc = await Language.create({
      language_id: slug,
      language_name: name.trim(),
      language_code: code,
      native_name: name.trim()
    })
  }
  langCache[key] = doc
  return doc
}

const resolveArtist = async (name) => {
  if (!name) return null
  const key = name.trim().toLowerCase()
  if (artistCache[key]) return artistCache[key]
  
  let doc = await Artist.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } })
  if (!doc) {
    const randomSuffix = Math.random().toString(36).substring(2, 6)
    const slug = `${key.replace(/[^a-z0-9]/g, '-')}-${randomSuffix}`
    doc = await Artist.create({
      artist_id: slug,
      name: name.trim()
    })
  }
  artistCache[key] = doc
  return doc
}

const resolveGenre = async (name) => {
  if (!name) return null
  const key = name.trim().toLowerCase()
  if (genreCache[key]) return genreCache[key]
  
  let doc = await Genre.findOne({ genre_name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } })
  if (!doc) {
    const slug = key.replace(/\s+/g, '-')
    doc = await Genre.create({
      genre_id: slug,
      genre_name: name.trim()
    })
  }
  genreCache[key] = doc
  return doc
}

const resolveAlbum = async (title, artistId) => {
  if (!title) return null
  const key = `${title.trim().toLowerCase()}_${artistId || 'none'}`
  if (albumCache[key]) return albumCache[key]
  
  let query = { title: { $regex: new RegExp(`^${title.trim()}$`, 'i') } }
  if (artistId) query.artist_id = artistId

  let doc = await Album.findOne(query)
  if (!doc) {
    const artistSlugPart = artistId ? artistId.toString().slice(-6) : Math.random().toString(36).substring(2, 6)
    const slug = `${title.trim().toLowerCase().replace(/[^a-z0-9]/g, '-')}-${artistSlugPart}`
    doc = await Album.create({
      album_id: slug,
      title: title.trim(),
      artist_id: artistId || new mongoose.Types.ObjectId()
    })
  }
  albumCache[key] = doc
  return doc
}

const resolveMood = async (name) => {
  if (!name) return null
  const key = name.trim().toLowerCase()
  if (moodCache[key]) return moodCache[key]
  
  let doc = await Mood.findOne({ mood_name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } })
  if (!doc) {
    const slug = key
    doc = await Mood.create({
      mood_id: slug,
      mood_name: name.trim()
    })
  }
  moodCache[key] = doc
  return doc
}

// =======================
// GET ALL SONGS (PAGINATED + FILTERED)
// =======================
const handleGetSongs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    const filter = { approved: true }
    
    if (req.query.mood) {
      filter.$or = [
        { mood: { $regex: new RegExp(`^${req.query.mood}$`, 'i') } },
        { moods: { $regex: new RegExp(`^${req.query.mood}$`, 'i') } }
      ]
    }
    if (req.query.genre) filter.genre = { $regex: new RegExp(`^${req.query.genre}$`, 'i') }
    if (req.query.language) filter.language = { $regex: new RegExp(`^${req.query.language}$`, 'i') }
    if (req.query.industry) filter.industry = { $regex: new RegExp(`^${req.query.industry}$`, 'i') }
    
    if (req.query.explicit_content !== undefined) {
      filter.explicit_content = req.query.explicit_content === 'true'
    }
    
    if (req.query.tags) {
      const tagsList = typeof req.query.tags === 'string' ? req.query.tags.split(',') : req.query.tags
      filter.tags = { $in: tagsList.map(t => new RegExp(`^${t.trim()}$`, 'i')) }
    }

    const songs = await Song.find(filter)
      .populate('language_id primary_artist_id album_id genre_id mood_ids')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)

    const total = await Song.countDocuments(filter)

    res.json({
      success: true,
      songs: await Promise.all(songs.map(s => resolveSongPlayback(s))),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

router.get('/songs', handleGetSongs)
router.get('/', handleGetSongs)

// =======================
// GET SONG BY ID (WITH ADAPTER RIGHTS RESOLUTION)
// =======================
const handleGetSongById = async (req, res) => {
  try {
    const song = await Song.findById(req.params.id)
      .populate('language_id primary_artist_id album_id genre_id mood_ids')
    if (!song) return res.status(404).json({ message: 'Song not found' })
    
    res.json(await resolveSongPlayback(song))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

// =======================
// COMBINED FILTER LOOKUPS
// =======================
const handleFilter = async (req, res) => {
  try {
    const filter = { approved: true }
    if (req.query.mood) {
      filter.$or = [
        { mood: { $regex: new RegExp(`^${req.query.mood}$`, 'i') } },
        { moods: { $regex: new RegExp(`^${req.query.mood}$`, 'i') } }
      ]
    }
    if (req.query.language) filter.language = { $regex: new RegExp(`^${req.query.language}$`, 'i') }
    if (req.query.industry) filter.industry = { $regex: new RegExp(`^${req.query.industry}$`, 'i') }
    if (req.query.genre) filter.genre = { $regex: new RegExp(`^${req.query.genre}$`, 'i') }
    
    const songs = await Song.find(filter).populate('language_id primary_artist_id album_id genre_id').limit(50)
    res.json(songs)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

router.get('/filter', handleFilter)
router.get('/songs/filter', handleFilter)

// =======================
// GET TRENDING SONGS (by popularity, Spotify CSV aware)
// =======================
router.get('/trending', async (req, res) => {
  try {
    const limit  = Math.min(parseInt(req.query.limit) || 20, 50)
    const page   = parseInt(req.query.page) || 1
    const skip   = (page - 1) * limit
    const source = req.query.source // optional: 'spotify_csv' | 'manual' | undefined

    const filter = { approved: true, popularity: { $gt: 0 } }
    if (source) filter.source = source

    const songs = await Song.find(filter)
      .sort({ popularity: -1 })
      .skip(skip)
      .limit(limit)
      .select('title artist album cover popularity mood moods genre language spotify_id playback_type audio_features source duration')

    const resolvedSongs = await Promise.all(songs.map(s => resolveSongPlayback(s)))
    const total = await Song.countDocuments(filter)

    res.json({
      success: true,
      songs: resolvedSongs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// GET DATASET STATISTICS
// =======================
router.get('/stats', async (req, res) => {
  try {
    const [
      totalSongs,
      spotifySongs,
      manualSongs,
      bulkSongs,
      totalArtists,
      totalAlbums
    ] = await Promise.all([
      Song.countDocuments({ approved: true }),
      Song.countDocuments({ source: 'spotify_csv', approved: true }),
      Song.countDocuments({ source: 'manual', approved: true }),
      Song.countDocuments({ source: 'bulk_import', approved: true }),
      Song.distinct('artist').then(a => a.length),
      Song.distinct('album').then(a => a.length)
    ])

    // Mood distribution
    const moodDist = await Song.aggregate([
      { $match: { approved: true } },
      { $group: { _id: '$mood', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ])

    // Genre distribution
    const genreDist = await Song.aggregate([
      { $match: { approved: true, genre: { $exists: true, $ne: '' } } },
      { $group: { _id: '$genre', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ])

    res.json({
      success: true,
      stats: {
        totalSongs,
        bySource: { spotify_csv: spotifySongs, manual: manualSongs, bulk_import: bulkSongs },
        totalArtists,
        totalAlbums,
        moodDistribution: moodDist,
        genreDistribution: genreDist
      }
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// ADMIN: TRIGGER DATASET IMPORT
// =======================
router.post('/admin/dataset-import', protect, admin, async (req, res) => {
  try {
    const { spawn } = require('child_process')
    const path = require('path')
    const scriptPath = path.resolve(__dirname, '../scripts/import-spotify-csv.js')
    const csvPath = path.resolve(__dirname, '../data/universal_top_spotify_songs.csv')

    // Check if script and CSV exist
    const fs = require('fs')
    if (!fs.existsSync(scriptPath)) {
      return res.status(404).json({ success: false, message: 'Import script not found' })
    }
    if (!fs.existsSync(csvPath)) {
      return res.status(404).json({ success: false, message: `CSV file not found at: ${csvPath}` })
    }

    // Respond immediately — import runs in background
    res.json({
      success: true,
      message: 'Dataset import started in background. Check server logs for progress.',
      csvPath,
      startedAt: new Date().toISOString()
    })

    // Spawn as detached background process
    const child = spawn(process.execPath, [scriptPath, '--csv', csvPath], {
      detached: true,
      stdio: 'ignore',
      env: { ...process.env }
    })
    child.unref()
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// =======================
// SEARCH SONGS
// =======================
const handleSearch = async (req, res) => {
  try {
    const { q } = req.query
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    let query = { approved: true }
    let cleanQ = q || ''
    
    let extractedLanguage = null
    let extractedIndustry = null
    let extractedMood = null
    let extractedGenre = null

    const languages = ['Telugu', 'English', 'Hindi', 'Tamil', 'Malayalam', 'Kannada', 'Korean', 'Punjabi']
    const industries = ['Tollywood', 'Bollywood', 'Kollywood', 'Mollywood', 'Sandalwood', 'Hollywood', 'K-Pop']
    const moods = ['Happy', 'Sad', 'Romantic', 'Angry', 'Calm', 'Energetic', 'Relaxed', 'Excited', 'Motivational', 'Focus', 'Party', 'Sleep', 'Stressed']
    const genres = ['Pop', 'Rock', 'Melody', 'Classical', 'Hip-Hop', 'Devotional', 'Workout', 'Jazz']

    const words = cleanQ.split(/\s+/)
    words.forEach(word => {
      const cleanWord = word.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase()
      if (!cleanWord) return

      const matchedLang = languages.find(l => l.toLowerCase() === cleanWord)
      if (matchedLang) {
        extractedLanguage = matchedLang
        cleanQ = cleanQ.replace(new RegExp(`\\b${word}\\b`, 'gi'), '')
      }

      const matchedInd = industries.find(i => i.toLowerCase() === cleanWord || (cleanWord === 'kpop' && i === 'K-Pop'))
      if (matchedInd) {
        extractedIndustry = matchedInd
        cleanQ = cleanQ.replace(new RegExp(`\\b${word}\\b`, 'gi'), '')
      }

      const matchedMood = moods.find(m => m.toLowerCase() === cleanWord)
      if (matchedMood) {
        extractedMood = matchedMood
        cleanQ = cleanQ.replace(new RegExp(`\\b${word}\\b`, 'gi'), '')
      }

      const matchedGenre = genres.find(g => g.toLowerCase() === cleanWord)
      if (matchedGenre) {
        extractedGenre = matchedGenre
        cleanQ = cleanQ.replace(new RegExp(`\\b${word}\\b`, 'gi'), '')
      }
    })

    cleanQ = cleanQ.replace(/\b(songs?|musics?|tracks?|audio)\b/gi, '').trim()

    const language = req.query.language || extractedLanguage
    const industry = req.query.industry || extractedIndustry
    const mood = req.query.mood || extractedMood
    const genre = req.query.genre || extractedGenre
    const tags = req.query.tags
    const explicit_content = req.query.explicit_content

    if (language) query.language = { $regex: new RegExp(`^${language}$`, 'i') }
    if (industry) query.industry = { $regex: new RegExp(`^${industry}$`, 'i') }
    if (genre) query.genre = { $regex: new RegExp(`^${genre}$`, 'i') }
    
    if (mood) {
      query.$or = [
        { mood: { $regex: new RegExp(`^${mood}$`, 'i') } },
        { moods: { $regex: new RegExp(`^${mood}$`, 'i') } }
      ]
    }

    if (explicit_content !== undefined) {
      query.explicit_content = explicit_content === 'true'
    }

    if (tags) {
      const tagsList = typeof tags === 'string' ? tags.split(',') : tags
      query.tags = { $in: tagsList.map(t => new RegExp(`^${t.trim()}$`, 'i')) }
    }

    if (cleanQ) {
      const textQuery = { $regex: cleanQ, $options: 'i' }
      const textConditions = [
        { title: textQuery },
        { artist: textQuery },
        { album: textQuery },
        { singer: textQuery }
      ]

      if (query.$or) {
        query.$and = [
          { $or: query.$or },
          { $or: textConditions }
        ]
        delete query.$or
      } else {
        query.$or = textConditions
      }
    }

    const songs = await Song.find(query)
      .populate('language_id primary_artist_id album_id genre_id mood_ids')
      .sort({ provider: -1, popularity: -1 })
      .skip(skip)
      .limit(limit)

    const resolvedSongs = await Promise.all(songs.map(s => resolveSongPlayback(s)))
    const total = await Song.countDocuments(query)

    res.json({
      success: true,
      songs: resolvedSongs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

router.get('/search', handleSearch)
router.get('/songs/search', handleSearch)

// =======================
// RECOMMENDATIONS ENGINE
// =======================
router.post('/recommend', optionalProtect, async (req, res) => {
  try {
    const { mood, weather, timeOfDay, language, languages, genre, genres, artist, artists, industry, industries } = req.body
    const user = req.user ? await User.findById(req.user._id) : null
    const recommendedSongs = await getRecommendations(user, {
      mood,
      weather,
      timeOfDay,
      language,
      languages,
      genre,
      genres,
      artist,
      artists,
      industry,
      industries,
      limit: 30
    })
    res.json(await Promise.all(recommendedSongs.map(s => resolveSongPlayback(s, { weather }))))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// RESOLVE PLAYBACK ADAPTER ROUTE
// =======================
router.post('/resolve-playback', optionalProtect, async (req, res) => {
  try {
    const { song, songId, mood, weather } = req.body
    let songDoc = song
    if (!songDoc && songId) {
      songDoc = await Song.findById(songId).populate('language_id primary_artist_id album_id genre_id mood_ids')
    }
    if (!songDoc) {
      return res.status(404).json({ success: false, message: 'Song not found or no song payload provided' })
    }
    const resolved = await resolveSongPlayback(songDoc, { weather, mood })
    res.json({ success: true, song: resolved })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// =======================
// YOUTUBE SEARCH & PLAYBACK RESOLUTION ENDPOINT
// =======================
router.post('/youtube-search', optionalProtect, async (req, res) => {
  try {
    const { title, artist, album, language, songId, song, forceSearch } = req.body
    let songMetadata = song ? { ...song, forceSearch: Boolean(forceSearch) } : { title, artist, album, language, forceSearch: Boolean(forceSearch) }

    if (songId && (!songMetadata.title || !songMetadata.artist)) {
      const dbSong = await Song.findById(songId)
      if (dbSong) {
        songMetadata = {
          _id: dbSong._id,
          id: dbSong._id,
          title: dbSong.title,
          artist: dbSong.artist,
          album: dbSong.album,
          language: dbSong.language,
          provider_song_id: dbSong.provider_song_id,
          provider: dbSong.provider,
          forceSearch: Boolean(forceSearch)
        }
      }
    }

    if (!songMetadata.title && !songMetadata.artist) {
      return res.status(400).json({ success: false, message: 'Song title or artist is required for search' })
    }

    const searchResult = await searchSongOnYouTube(songMetadata)
    res.json(searchResult)
  } catch (err) {
    console.error('YouTube Search API error:', err)
    res.status(500).json({
      success: false,
      message: err.message,
      fallbackSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${req.body.title || ''} ${req.body.artist || ''} official audio`.trim())}`
    })
  }
})

router.get('/youtube-search', optionalProtect, async (req, res) => {
  try {
    const { q, title, artist } = req.query
    const songMetadata = {
      title: title || q,
      artist: artist || ''
    }

    if (!songMetadata.title) {
      return res.status(400).json({ success: false, message: 'Search query is required' })
    }

    const searchResult = await searchSongOnYouTube(songMetadata)
    res.json(searchResult)
  } catch (err) {
    console.error('YouTube Search GET API error:', err)
    res.status(500).json({ success: false, message: err.message })
  }
})

// =======================
// FAVORITES OPERATIONS
// =======================
router.get('/favorites', protect, async (req, res) => {
  try {
    const favs = await Favorite.find({ user: req.user._id })
    const favSongIds = favs.map(f => f.songId)
    const songs = await Song.find({ _id: { $in: favSongIds }, approved: true })
      .populate('language_id primary_artist_id album_id genre_id')
    res.json(await Promise.all(songs.map(s => resolveSongPlayback(s))))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/favorites/toggle', protect, async (req, res) => {
  try {
    const { songId } = req.body
    if (!songId) return res.status(400).json({ message: "Song ID required" })

    const existing = await Favorite.findOne({ user: req.user._id, songId })
    if (existing) {
      await existing.deleteOne()
      return res.json({ liked: false, message: 'Removed from favorites' })
    } else {
      await Favorite.create({ user: req.user._id, songId })
      return res.json({ liked: true, message: 'Added to favorites' })
    }
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// MOOD LOGGING
// =======================
router.post('/moods/log', protect, async (req, res) => {
  try {
    const { mood, weather, heartRate } = req.body
    if (!mood) return res.status(400).json({ message: "Mood is required" })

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

router.get('/moods/history', protect, async (req, res) => {
  try {
    const history = await MoodLog.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(15)
    res.json(history)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// PLAYBACK HISTORY
// =======================
router.get('/history', protect, async (req, res) => {
  try {
    const history = await History.find({ user: req.user._id })
      .populate({
        path: 'song',
        populate: { path: 'primary_artist_id language_id genre_id album_id' }
      })
      .sort({ playedAt: -1 })
      .limit(50)
    res.json(history)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/history', protect, async (req, res) => {
  try {
    const { songId, duration, moodLogged } = req.body
    if (!songId) return res.status(400).json({ message: 'Song ID is required' })

    const song = await Song.findById(songId)
    if (!song) return res.status(404).json({ message: 'Song not found' })

    const log = await History.create({
      user: req.user._id,
      song: songId,
      duration: duration || 0,
      moodLogged: moodLogged || song.mood
    })

    // Increment local playCount analytics
    song.playCount = (song.playCount || 0) + 1
    await song.save()

    res.status(201).json(log)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// PLAYLISTS OPERATIONS
// =======================
router.get('/playlists', protect, async (req, res) => {
  try {
    const list = await Playlist.find({ user: req.user._id })
      .populate({
        path: 'songs',
        populate: { path: 'primary_artist_id language_id genre_id album_id' }
      })
    const resolvedList = await Promise.all(list.map(async pl => {
      const plObj = pl.toObject()
      plObj.songs = await Promise.all(plObj.songs.map(s => resolveSongPlayback(s)))
      return plObj
    }))
    res.json(resolvedList)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/playlists/public', optionalProtect, async (req, res) => {
  try {
    const list = await Playlist.find({ isPublic: true })
      .populate('user', 'name')
      .populate({
        path: 'songs',
        populate: { path: 'primary_artist_id language_id genre_id album_id' }
      })
    const resolvedList = await Promise.all(list.map(async pl => {
      const plObj = pl.toObject()
      plObj.songs = await Promise.all(plObj.songs.map(s => resolveSongPlayback(s)))
      return plObj
    }))
    res.json(resolvedList)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/playlists', protect, async (req, res) => {
  try {
    const { name, description, isPublic } = req.body
    if (!name) return res.status(400).json({ message: 'Playlist name is required' })

    const playlist = await Playlist.create({
      name,
      description,
      isPublic: !!isPublic,
      user: req.user._id,
      songs: []
    })
    res.status(201).json(playlist)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.get('/playlists/:id', async (req, res) => {
  try {
    const playlist = await Playlist.findById(req.params.id)
      .populate({
        path: 'songs',
        populate: { path: 'primary_artist_id language_id genre_id album_id' }
      })
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' })
    const plObj = playlist.toObject()
    plObj.songs = await Promise.all(plObj.songs.map(s => resolveSongPlayback(s)))
    res.json(plObj)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.delete('/playlists/:id', protect, async (req, res) => {
  try {
    const playlist = await Playlist.findOneAndDelete({ _id: req.params.id, user: req.user._id })
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' })
    res.json({ success: true, message: 'Playlist deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/playlists/:id/songs', protect, async (req, res) => {
  try {
    const { songId } = req.body
    if (!songId) return res.status(400).json({ message: 'Song ID is required' })

    const playlist = await Playlist.findOne({ _id: req.params.id, user: req.user._id })
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' })

    if (playlist.songs.includes(songId)) {
      return res.status(400).json({ message: 'Song already in playlist' })
    }

    playlist.songs.push(songId)
    await playlist.save()
    
    const updatedPlaylist = await Playlist.findById(req.params.id)
      .populate({
        path: 'songs',
        populate: { path: 'primary_artist_id language_id genre_id album_id' }
      })
    const plObj = updatedPlaylist.toObject()
    plObj.songs = await Promise.all(plObj.songs.map(s => resolveSongPlayback(s)))
    res.json(plObj)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.delete('/playlists/:id/songs/:songId', protect, async (req, res) => {
  try {
    const playlist = await Playlist.findOne({ _id: req.params.id, user: req.user._id })
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' })

    playlist.songs = playlist.songs.filter(s => s.toString() !== req.params.songId)
    await playlist.save()

    const updatedPlaylist = await Playlist.findById(req.params.id)
      .populate({
        path: 'songs',
        populate: { path: 'primary_artist_id language_id genre_id album_id' }
      })
    const plObj = updatedPlaylist.toObject()
    plObj.songs = await Promise.all(plObj.songs.map(s => resolveSongPlayback(s)))
    res.json(plObj)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// BATCH DATASET IMPORT (ADMIN ONLY)
// =======================
const handleImport = async (req, res) => {
  try {
    const { songs } = req.body
    if (!songs || !Array.isArray(songs)) {
      return res.status(400).json({ success: false, message: 'Songs array is required' })
    }

    let successCount = 0
    let duplicateCount = 0
    let errorCount = 0
    const errors = []

    for (let i = 0; i < songs.length; i++) {
      const s = songs[i]
      
      const title = s.title || s.song_title
      const artistName = s.artist || s.artist_name || (Array.isArray(s.artists) ? s.artists[0] : s.artists)
      const audio_url = s.audio_url || s.url || s.source_url || s.preview_url
      
      // 1. Validate required fields
      if (!title || !artistName) {
        errorCount++
        errors.push(`Row ${i + 1}: Missing required title or artist`)
        continue
      }

      // Resolve relational documents (utilizing local memory caches)
      const artistDoc = await resolveArtist(artistName)
      const langDoc = await resolveLanguage(s.language || 'English')
      const genreDoc = await resolveGenre(s.genre || (Array.isArray(s.genres) ? s.genres[0] : s.genres) || 'Pop')
      const albumDoc = await resolveAlbum(s.album || 'Single', artistDoc?._id)

      // Resolve moods lists
      const moodIds = []
      let moodsList = []
      if (s.moods) {
        moodsList = Array.isArray(s.moods) ? s.moods : s.moods.split(',').map(m => m.trim())
      } else if (s.mood) {
        moodsList = Array.isArray(s.mood) ? s.mood : s.mood.split(',').map(m => m.trim())
      }
      
      for (const mName of moodsList) {
        const moodDoc = await resolveMood(mName)
        if (moodDoc) moodIds.push(moodDoc._id)
      }

      const primaryMood = moodsList[0] || 'Relaxed'

      // Check duplicates to avoid provider conflicts or title overlaps
      let duplicateDoc = null
      if (s.provider_song_id) {
        duplicateDoc = await Song.findOne({ provider: s.provider || 'authorized_provider', provider_song_id: s.provider_song_id })
      } else {
        duplicateDoc = await Song.findOne({ title: title.trim(), artist: artistName.trim() })
      }

      let tagsList = []
      if (s.tags) {
        tagsList = Array.isArray(s.tags) ? s.tags : s.tags.split(',').map(t => t.trim())
      }

      const songData = {
        song_id: s.song_id || s.provider_song_id || undefined,
        title: title.trim(),
        original_title: s.original_title || title.trim(),
        
        // References
        language_id: langDoc?._id,
        primary_artist_id: artistDoc?._id,
        album_id: albumDoc?._id,
        genre_id: genreDoc?._id,
        mood_ids: moodIds,

        // Legacy values
        artist: artistName.trim(),
        singer: s.singer || artistName.trim(),
        album: s.album || 'Single',
        duration: s.duration || '3:00',
        duration_seconds: s.duration_seconds || 180,
        mood: primaryMood,
        moods: moodsList,
        genre: s.genre || 'Pop',
        language: s.language || 'English',
        industry: s.industry || 'Hollywood',
        cover: s.cover_image_url || s.cover_image || s.cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop',
        cover_image: s.cover_image_url || s.cover_image || s.cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop',
        cover_image_url: s.cover_image_url || s.cover_image || s.cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop',
        url: audio_url || 'unavailable',
        audio_url: audio_url || 'unavailable',
        source_url: s.source_url || audio_url || '',
        preview_url: s.preview_url || audio_url || '',
        lyrics: s.lyrics || '',
        releaseYear: parseInt(s.release_year || s.releaseYear) || 2025,
        release_year: parseInt(s.release_year || s.releaseYear) || 2025,
        explicit_content: s.explicit_content === true || s.explicit_content === 'true',
        tags: tagsList,
        approved: true,

        // Provider mappings
        provider: s.provider || 'authorized_provider',
        provider_song_id: s.provider_song_id || s.song_id || null,
        provider_url: s.provider_url || s.source_url || '',
        playback_type: s.playback_type || (audio_url ? 'preview' : 'unavailable')
      }

      if (duplicateDoc) {
        Object.assign(duplicateDoc, songData)
        await duplicateDoc.save()
        duplicateCount++
        successCount++
      } else {
        await Song.create(songData)
        successCount++
      }
    }

    res.json({
      success: true,
      summary: {
        totalProcessed: songs.length,
        imported: successCount - duplicateCount,
        updated: duplicateCount,
        failed: errorCount
      },
      errors
    })
  } catch (err) {
    console.error('🔥 IMPORT SONGS ERROR:', err)
    res.status(500).json({ success: false, message: err.message })
  }
}

router.post('/import', protect, admin, handleImport)
router.post('/songs/import', protect, admin, handleImport)

// =======================
// ADMIN CRUD OPERATIONS
// =======================
const handleCreateSong = async (req, res) => {
  try {
    const { title, artist, singer, album, duration, mood, genre, language, cover, url, lyrics, industry, release_year, tags, explicit_content, provider, provider_song_id, playback_type } = req.body
    if (!title || !artist || !mood || !genre || !language) {
      return res.status(400).json({ message: 'Title, artist, mood, genre, and language are required' })
    }

    // Resolve lookups
    const artistDoc = await resolveArtist(artist)
    const langDoc = await resolveLanguage(language)
    const genreDoc = await resolveGenre(genre)
    const albumDoc = await resolveAlbum(album || 'Single', artistDoc?._id)
    const moodDoc = await resolveMood(mood)

    const song = await Song.create({
      title,
      artist,
      singer: singer || artist,
      album: album || 'Single',
      duration: duration || '3:00',
      mood,
      moods: [mood],
      genre,
      language,
      cover: cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop',
      url: url || 'unavailable',
      lyrics: lyrics || '',
      industry: industry || 'Hollywood',
      release_year: release_year || 2025,
      tags: tags || [],
      explicit_content: !!explicit_content,
      approved: true,

      // Relations
      language_id: langDoc?._id,
      primary_artist_id: artistDoc?._id,
      album_id: albumDoc?._id,
      genre_id: genreDoc?._id,
      mood_ids: moodDoc ? [moodDoc._id] : [],

      // Providers
      provider: provider || 'authorized_provider',
      provider_song_id: provider_song_id || null,
      playback_type: playback_type || (url ? 'preview' : 'unavailable')
    })
    res.status(201).json(await resolveSongPlayback(song))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

router.post('/songs', protect, admin, handleCreateSong)
router.post('/', protect, admin, handleCreateSong)

const handleUpdateSong = async (req, res) => {
  try {
    const song = await Song.findById(req.params.id)
    if (!song) return res.status(404).json({ message: 'Song not found' })

    const fields = [
      'title', 'artist', 'singer', 'album', 'duration', 'mood', 'genre', 'language', 
      'cover', 'cover_image', 'url', 'audio_url', 'source_url', 'preview_url', 
      'lyrics', 'approved', 'industry', 'release_year', 'releaseYear', 'tags', 
      'explicit_content', 'provider', 'provider_song_id', 'playback_type'
    ]
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        song[field] = req.body[field]
      }
    })

    // Resolve lookups if changed
    if (req.body.artist) {
      const art = await resolveArtist(req.body.artist)
      song.primary_artist_id = art?._id
    }
    if (req.body.language) {
      const lan = await resolveLanguage(req.body.language)
      song.language_id = lan?._id
    }
    if (req.body.genre) {
      const gen = await resolveGenre(req.body.genre)
      song.genre_id = gen?._id
    }
    if (req.body.album) {
      const alb = await resolveAlbum(req.body.album, song.primary_artist_id)
      song.album_id = alb?._id
    }

    await song.save()
    res.json(await resolveSongPlayback(song))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

router.put('/songs/:id', protect, admin, handleUpdateSong)
router.put('/:id', protect, admin, handleUpdateSong)

const handleDeleteSong = async (req, res) => {
  try {
    const song = await Song.findByIdAndDelete(req.params.id)
    if (!song) return res.status(404).json({ message: 'Song not found' })
    res.json({ success: true, message: 'Song deleted successfully' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

router.delete('/songs/:id', protect, admin, handleDeleteSong)
router.delete('/:id', protect, admin, handleDeleteSong)

router.patch('/songs/:id/approve', protect, admin, async (req, res) => {
  try {
    const { approved } = req.body
    const song = await Song.findById(req.params.id)
    if (!song) return res.status(404).json({ message: 'Song not found' })

    song.approved = !!approved
    await song.save()
    res.json({ success: true, message: `Song approved status set to ${approved}`, song })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// DASHBOARD & ADMIN STATISTICS
// =======================
router.get('/stats', protect, async (req, res) => {
  try {
    const songCount = await Song.countDocuments({})
    const userCount = await User.countDocuments({})
    const activeUserCount = await User.countDocuments({ status: 'active' })
    const logsCount = await MoodLog.countDocuments({})
    const playlistCount = await Playlist.countDocuments({})
    const historyCount = await History.countDocuments({})

    const moodDist = await MoodLog.aggregate([
      { $group: { _id: '$mood', count: { $sum: 1 } } }
    ])

    const topSongs = await Song.find({ approved: true })
      .sort({ playCount: -1 })
      .limit(5)
      .select('title artist cover playCount')

    const popularGenres = await Song.aggregate([
      { $group: { _id: '$genre', count: { $sum: '$playCount' } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ])

    res.json({
      songs: songCount,
      users: userCount,
      activeUsers: activeUserCount,
      playlists: playlistCount,
      moodLogs: logsCount,
      totalPlays: historyCount,
      moodDistribution: moodDist,
      mostPlayedSongs: topSongs,
      mostPopularGenres: popularGenres
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// MEDIA UPLOAD FOR ADMIN
// =======================
const upload = require('../middleware/upload')

router.post('/admin/upload-media', protect, admin, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file was uploaded.' })
    }
    const fileUrl = `/uploads/${req.file.filename}`
    res.json({
      success: true,
      message: 'File uploaded successfully!',
      url: fileUrl,
      filename: req.file.filename,
      size: req.file.size
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

router.get('/:id', handleGetSongById)
router.get('/songs/:id', handleGetSongById)

module.exports = router
