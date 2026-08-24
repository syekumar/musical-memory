const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const dotenv = require('dotenv')
const path = require('path')
const fs = require('fs')

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') })
dotenv.config({ path: path.join(__dirname, '../../.env') })

const User = require('../models/User')
const Song = require('../models/Song')
const Playlist = require('../models/Playlist')
const Favorite = require('../models/Favorite')
const MoodLog = require('../models/MoodLog')
const Language = require('../models/Language')
const Genre = require('../models/Genre')
const Mood = require('../models/Mood')
const Artist = require('../models/Artist')
const Album = require('../models/Album')

// Royalty-free verified playable MP3 streams for fallback
const MOCK_AUDIO_URLS = [
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
  'https://files.freemusicarchive.org/storage-freemusicarchive-org/music/no_curator/Tours/Enthusiast/Tours_-_01_-_Enthusiast.mp3',
  'https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Kai_Engel/Idea/Kai_Engel_-_01_-_Idea.mp3'
]

const MOCK_COVERS = [
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&h=500&fit=crop',
  'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=500&h=500&fit=crop',
  'https://images.unsplash.com/photo-1486591978090-58e619d37fe7?w=500&h=500&fit=crop',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&h=500&fit=crop',
  'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=500&h=500&fit=crop',
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&h=500&fit=crop',
  'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=500&h=500&fit=crop'
]

const LANGUAGES_LIST = [
  { language_id: 'telugu', language_name: 'Telugu', language_code: 'te', native_name: 'తెలుగు' },
  { language_id: 'hindi', language_name: 'Hindi', language_code: 'hi', native_name: 'हिन्दी' },
  { language_id: 'tamil', language_name: 'Tamil', language_code: 'ta', native_name: 'தமிழ்' },
  { language_id: 'english', language_name: 'English', language_code: 'en', native_name: 'English' },
  { language_id: 'punjabi', language_name: 'Punjabi', language_code: 'pa', native_name: 'ਪੰਜਾਬੀ' },
  { language_id: 'malayalam', language_name: 'Malayalam', language_code: 'ml', native_name: 'മലയാളം' },
  { language_id: 'kannada', language_name: 'Kannada', language_code: 'kn', native_name: 'ಕನ್ನಡ' },
  { language_id: 'korean', language_name: 'Korean', language_code: 'ko', native_name: '한국어' },
  { language_id: 'spanish', language_name: 'Spanish', language_code: 'es', native_name: 'Español' }
]

const GENRES_LIST = [
  'Pop', 'Rock', 'Melody', 'Classical', 'Hip-Hop', 'Folk', 'R&B',
  'Dance', 'Devotional', 'Romantic', 'Acoustic', 'Lo-fi', 'Ambient'
]

const MOODS_LIST = [
  'Happy', 'Sad', 'Energetic', 'Relaxed', 'Stressed', 'Angry',
  'Romantic', 'Calm', 'Excited', 'Motivational', 'Focus', 'Party', 'Sleep', 'Peaceful', 'Emotional'
]

const LANG_TO_IND = {
  'Telugu': 'Tollywood',
  'Hindi': 'Bollywood',
  'Tamil': 'Kollywood',
  'Malayalam': 'Mollywood',
  'Kannada': 'Sandalwood',
  'English': 'Hollywood',
  'Korean': 'K-Pop',
  'Punjabi': 'Punjabi',
  'Spanish': 'Latin'
}

const ADJECTIVES = ['Silent', 'Dancing', 'Ethereal', 'Savage', 'Cosmic', 'Golden', 'Melancholy', 'Electric', 'Velvet', 'Midnight', 'Whispering', 'Mystic', 'Summer', 'Winter', 'Eternal', 'Shadowy']
const NOUNS = ['Breeze', 'Rain', 'Fire', 'Soul', 'Dreams', 'Vibes', 'Heart', 'Echoes', 'Waves', 'Sparks', 'Silence', 'Rhyme', 'Sky', 'River', 'Starlight', 'Horizon']
const ARTISTS = ['Acoustic Guru', 'Lofi Dreamer', 'Synthwave Engine', 'Brass Collective', 'Mellow Vibe', 'Retro Future', 'Zen Master', 'Symphony Project', 'Vocal Muse', 'The Beatmakers']

function generateDuration() {
  const mins = Math.floor(Math.random() * 3) + 2 // 2 to 4 mins
  const secs = Math.floor(Math.random() * 60).toString().padStart(2, '0')
  return `${mins}:${secs}`
}

const weatherMap = {
  'happy': ['sunny', 'hot'],
  'energetic': ['sunny', 'hot', 'windy'],
  'excited': ['sunny', 'hot'],
  'party': ['sunny', 'hot'],
  'motivational': ['sunny', 'windy'],
  'calm': ['cloudy', 'cold', 'windy'],
  'relaxed': ['cloudy', 'cold', 'windy'],
  'peaceful': ['cloudy', 'cold'],
  'sleep': ['cloudy', 'cold'],
  'focus': ['cloudy', 'cold'],
  'sad': ['rainy', 'cold', 'stormy', 'snowy'],
  'lonely': ['rainy', 'cold', 'snowy'],
  'melancholic': ['rainy', 'cold', 'snowy'],
  'emotional': ['rainy', 'cold', 'cloudy'],
  'stressed': ['rainy', 'stormy', 'cold'],
  'angry': ['stormy', 'windy', 'hot']
}

const getWeatherTags = (moods = [], primaryMood) => {
  const tags = new Set()
  const mList = moods && moods.length > 0 ? moods : [primaryMood]
  mList.forEach(m => {
    if (m) {
      const wList = weatherMap[m.toLowerCase()] || []
      wList.forEach(w => tags.add(w))
    }
  })
  return Array.from(tags)
}

async function runSeed() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/moodmusic_db'
    console.log(`Connecting to database: ${mongoUri}`)
    await mongoose.connect(mongoUri)
    console.log('Connected to MongoDB! Cleaning collections...')

    await User.deleteMany({})
    await Song.deleteMany({})
    await Playlist.deleteMany({})
    await Favorite.deleteMany({})
    await MoodLog.deleteMany({})
    await Language.deleteMany({})
    await Genre.deleteMany({})
    await Mood.deleteMany({})
    await Artist.deleteMany({})
    await Album.deleteMany({})

    console.log('Collections cleared. Seeding lookup metadata collections...')

    // 1. Seed Languages
    const langDocs = await Language.insertMany(LANGUAGES_LIST.map(l => ({ ...l, is_active: true })))
    const langMap = {}
    langDocs.forEach(d => { langMap[d.language_name.toLowerCase()] = d._id })

    // 2. Seed Genres
    const genreDocs = await Genre.insertMany(GENRES_LIST.map(g => ({
      genre_id: g.toLowerCase().replace(/\s+/g, '-'),
      genre_name: g,
      is_active: true
    })))
    const genreMap = {}
    genreDocs.forEach(d => { genreMap[d.genre_name.toLowerCase()] = d._id })

    // 3. Seed Moods
    const moodDocs = await Mood.insertMany(MOODS_LIST.map(m => ({
      mood_id: m.toLowerCase().replace(/\s+/g, '-'),
      mood_name: m,
      is_active: true
    })))
    const moodMap = {}
    moodDocs.forEach(d => { moodMap[d.mood_name.toLowerCase()] = d._id })

    console.log('Metadata seeded. Generating users...')

    // Seed default users
    const salt = await bcrypt.genSalt(10)
    const userPasswordHash = await bcrypt.hash('password123', salt)

    const seedUsers = [
      {
        name: 'Demo Admin',
        email: 'admin@moodmusic.com',
        username: 'admin',
        phone: '9876543210',
        password: userPasswordHash,
        role: 'admin',
        status: 'active',
        verified: true,
        isOnboarded: true,
        preferredLanguages: ['Telugu', 'Hindi', 'Tamil', 'English', 'Punjabi'],
        favoriteGenres: ['Melody', 'Pop', 'Folk', 'Romantic'],
        favoriteArtists: ['Sid Sriram', 'Arijit Singh', 'Anirudh Ravichander', 'Ed Sheeran']
      },
      {
        name: 'Demo User',
        email: 'user@moodmusic.com',
        username: 'user',
        phone: '1234567890',
        password: userPasswordHash,
        role: 'user',
        status: 'active',
        verified: true,
        isOnboarded: true,
        preferredLanguages: ['Telugu', 'Hindi', 'Tamil', 'English'],
        favoriteGenres: ['Melody', 'Pop', 'Romantic', 'Folk'],
        favoriteArtists: ['Sid Sriram', 'Arijit Singh', 'Shilpa Rao', 'Anirudh Ravichander']
      }
    ]

    await User.insertMany(seedUsers)
    console.log('Seed users inserted successfully.')

    const songs = []

    // 4. Load Curated Real Songs Catalog (Telugu, Hindi, Tamil, English, Punjabi, Malayalam, Kannada, Korean, Spanish)
    const realCatalogPath = path.join(__dirname, '../data/real_songs_catalog.json')
    if (fs.existsSync(realCatalogPath)) {
      try {
        const rawCatalog = fs.readFileSync(realCatalogPath, 'utf8')
        const catalogTracks = JSON.parse(rawCatalog)
        
        for (const track of catalogTracks) {
          const ytId = track.provider_song_id || ''
          const streamUrl = ytId ? `https://www.youtube.com/watch?v=${ytId}` : MOCK_AUDIO_URLS[0]
          const cover = track.cover || track.cover_image || MOCK_COVERS[0]
          
          songs.push({
            ...track,
            cover,
            cover_image: cover,
            cover_image_url: cover,
            url: streamUrl,
            audio_url: streamUrl,
            source_url: streamUrl,
            preview_url: streamUrl,
            provider: ytId ? 'youtube' : 'authorized_provider',
            provider_song_id: ytId,
            playback_type: ytId ? 'provider_embed' : 'preview',
            audio_type: 'full_track',
            license_status: 'authorized_embed',
            language_id: langMap[(track.language || '').toLowerCase()] || undefined,
            genre_id: genreMap[(track.genre || '').toLowerCase()] || undefined,
            mood_ids: (track.moods || [track.mood]).map(m => moodMap[(m || '').toLowerCase()]).filter(Boolean),
            weather_tags: getWeatherTags(track.moods, track.mood),
            approved: true
          })
        }
        console.log(`Loaded and formatted ${catalogTracks.length} real songs across all languages from real_songs_catalog.json!`)
      } catch (err) {
        console.error('Error loading real_songs_catalog.json:', err.message)
      }
    }

    // 5. Load verified CC dataset from mood_music_dataset.json if available
    const datasetPath = path.join(__dirname, '../data/mood_music_dataset.json')
    if (fs.existsSync(datasetPath)) {
      try {
        const rawDataset = fs.readFileSync(datasetPath, 'utf8')
        const datasetTracks = JSON.parse(rawDataset)
        datasetTracks.forEach(t => {
          songs.push({
            ...t,
            approved: true
          })
        })
        console.log(`Loaded ${datasetTracks.length} tracks from mood_music_dataset.json`)
      } catch (err) {
        console.warn('Could not load mood_music_dataset.json:', err.message)
      }
    }

    // 6. Generate additional catalog entries to maintain the 10k collection
    console.log(`Generating additional diverse songs for catalog scaling (target 10k+ total)...`)
    
    const count = 10050
    const languages = ['English', 'Telugu', 'Hindi', 'Tamil', 'Punjabi', 'Malayalam', 'Kannada', 'Korean', 'Spanish']
    const genres = GENRES_LIST
    const moods = MOODS_LIST

    for (let i = 1; i <= count; i++) {
      const language = languages[i % languages.length]
      const industry = LANG_TO_IND[language] || 'Hollywood'
      const genre = genres[i % genres.length]
      const mood = moods[i % moods.length]
      
      const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]
      const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)]
      const artist = ARTISTS[Math.floor(Math.random() * ARTISTS.length)]
      
      const title = `${adj} ${noun} ${i}`
      const album = `${adj} Album`
      const singer = `Singer ${artist}`
      const lyrics = `Feel the ${mood} and ${genre} vibe in ${language} language.`
      
      const cover = MOCK_COVERS[i % MOCK_COVERS.length]
      const url = MOCK_AUDIO_URLS[i % MOCK_AUDIO_URLS.length]
      const duration = generateDuration()
      
      const releaseYear = 2010 + (i % 15)
      
      const secondMood = moods[(i + 3) % moods.length]
      const moodsList = [mood]
      if (secondMood !== mood) moodsList.push(secondMood)

      songs.push({
        song_id: `SID-${1000 + i}`,
        title,
        artist,
        singer,
        album,
        duration,
        mood,
        moods: moodsList,
        genre,
        language,
        industry,
        cover,
        cover_image: cover,
        cover_image_url: cover,
        url: url,
        audio_url: url,
        source_url: url,
        preview_url: url,
        playback_type: 'preview',
        audio_type: 'full_track',
        license_status: 'creative_commons',
        language_id: langMap[language.toLowerCase()] || undefined,
        genre_id: genreMap[genre.toLowerCase()] || undefined,
        mood_ids: moodsList.map(m => moodMap[m.toLowerCase()]).filter(Boolean),
        weather_tags: getWeatherTags(moodsList, mood),
        lyrics,
        releaseYear,
        release_year: releaseYear,
        popularity: Math.floor(Math.random() * 50) + 40,
        popularity_score: Math.floor(Math.random() * 50) + 40,
        tags: [genre, mood, industry, language],
        explicit_content: (i % 80 === 0),
        approved: true
      })
    }

    console.log('Inserting songs into MongoDB...')
    await Song.insertMany(songs)
    console.log(`Successfully seeded ${songs.length} songs into the database!`)

    await mongoose.disconnect()
    console.log('Database seeding finished successfully!')
  } catch (err) {
    console.error('Seeding error:', err)
    process.exit(1)
  }
}

runSeed()
