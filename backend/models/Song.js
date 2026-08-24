const mongoose = require('mongoose')

// Pre-load lookup schemas to guarantee registration
require('./Language')
require('./Artist')
require('./Album')
require('./Genre')
require('./Mood')

const songSchema = new mongoose.Schema(
  {
    song_id: {
      type: String,
      unique: true,
      sparse: true,
      trim: true
    },

    // Spotify CSV integration fields
    spotify_id: {
      type: String,
      unique: true,
      sparse: true,
      trim: true
    },
    source: {
      type: String,
      enum: ['manual', 'bulk_import', 'spotify_csv'],
      default: 'manual',
      trim: true
    },
    chart_countries: {
      type: [String],
      default: []
    },
    best_daily_rank: {
      type: Number,
      default: null
    },
    audio_features: {
      danceability:     { type: Number, default: null },
      energy:           { type: Number, default: null },
      key:              { type: Number, default: null },
      loudness:         { type: Number, default: null },
      mode:             { type: Number, default: null },
      speechiness:      { type: Number, default: null },
      acousticness:     { type: Number, default: null },
      instrumentalness: { type: Number, default: null },
      liveness:         { type: Number, default: null },
      valence:          { type: Number, default: null },
      tempo:            { type: Number, default: null },
      time_signature:   { type: Number, default: null }
    },
    title: {
      type: String,
      required: [true, 'Song title is required'],
      trim: true
    },
    original_title: {
      type: String,
      trim: true
    },
    
    // Normalized relations
    language_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Language'
    },
    primary_artist_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Artist'
    },
    album_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Album'
    },
    genre_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Genre'
    },
    mood_ids: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Mood'
      }
    ],

    // Legacy parameters maintained for 100% backward compatibility
    artist: {
      type: String,
      required: [true, 'Artist name is required'],
      trim: true
    },
    singer: {
      type: String,
      trim: true
    },
    album: {
      type: String,
      trim: true
    },
    duration: {
      type: String,
      default: '3:00'
    },
    duration_seconds: {
      type: Number,
      default: 180
    },
    mood: {
      type: String,
      required: [true, 'Mood is required'],
      trim: true
    },
    moods: {
      type: [String],
      default: []
    },
    genre: {
      type: String,
      required: [true, 'Genre is required'],
      trim: true
    },
    language: {
      type: String,
      required: [true, 'Language is required'],
      trim: true
    },
    industry: {
      type: String,
      default: 'Hollywood',
      trim: true
    },
    cover: {
      type: String,
      default: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop'
    },
    cover_image: {
      type: String,
      trim: true
    },
    cover_image_url: {
      type: String,
      trim: true
    },
    url: {
      type: String,
      // URL is optional for songs imported from CSV where playback is unavailable
      default: '',
    },
    audio_url: {
      type: String,
      trim: true
    },
    source_url: {
      type: String,
      trim: true
    },
    preview_url: {
      type: String,
      trim: true
    },
    lyrics: {
      type: String,
      default: ''
    },
    approved: {
      type: Boolean,
      default: true
    },
    energyLevel: {
      type: Number,
      default: 0.5
    },
    popularity: {
      type: Number,
      default: 0
    },
    popularity_score: {
      type: Number,
      default: 0
    },
    releaseYear: {
      type: Number,
      default: 2024
    },
    release_year: {
      type: Number,
      default: 2024
    },
    release_date: {
      type: Date
    },
    likes: {
      type: Number,
      default: 0
    },
    playCount: {
      type: Number,
      default: 0
    },
    tags: {
      type: [String],
      default: []
    },
    explicit_content: {
      type: Boolean,
      default: false
    },
    lyrics_available: {
      type: Boolean,
      default: false
    },

    // Playback and provider fields
    provider: {
      type: String,
      default: 'authorized_provider',
      trim: true
    },
    provider_song_id: {
      type: String,
      trim: true
    },
    provider_url: {
      type: String,
      trim: true
    },
    playback_type: {
      type: String,
      enum: ['preview', 'provider_embed', 'licensed_stream', 'local_licensed_audio', 'external_link', 'unavailable'],
      default: 'preview'
    },
    mood_tags: {
      type: [String],
      default: []
    },
    emotion_tags: {
      type: [String],
      default: []
    },
    audio_type: {
      type: String,
      enum: ['full_track', 'preview', 'unavailable'],
      default: 'preview'
    },
    license_status: {
      type: String,
      default: 'unspecified'
    },
    weather_tags: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true,
    autoIndex: false
  }
)

// Pre-validate hook to keep compatibility fields in sync before saving/validating
songSchema.pre('validate', async function () {
  // Ensure sparse unique fields are undefined if empty, whitespace, or null
  if (!this.song_id || (typeof this.song_id === 'string' && this.song_id.trim() === '')) {
    this.song_id = undefined
  }
  if (!this.spotify_id || (typeof this.spotify_id === 'string' && this.spotify_id.trim() === '')) {
    this.spotify_id = undefined
  }
  // Resolve artist reference to legacy string
  if (this.primary_artist_id && !this.artist) {
    try {
      const artistDoc = await mongoose.model('Artist').findById(this.primary_artist_id)
      if (artistDoc) this.artist = artistDoc.name
    } catch {}
  }
  
  // Resolve language reference to legacy string
  if (this.language_id && !this.language) {
    try {
      const langDoc = await mongoose.model('Language').findById(this.language_id)
      if (langDoc) this.language = langDoc.language_name
    } catch {}
  }

  // Resolve genre reference to legacy string
  if (this.genre_id && !this.genre) {
    try {
      const genreDoc = await mongoose.model('Genre').findById(this.genre_id)
      if (genreDoc) this.genre = genreDoc.genre_name
    } catch {}
  }

  // Resolve album reference to legacy string
  if (this.album_id && !this.album) {
    try {
      const albumDoc = await mongoose.model('Album').findById(this.album_id)
      if (albumDoc) this.album = albumDoc.title
    } catch {}
  }

  // Resolve cover image URLs
  if (this.cover_image_url && !this.cover) {
    this.cover = this.cover_image_url
  } else if (this.cover && !this.cover_image_url) {
    this.cover_image_url = this.cover
  }
  if (this.cover_image && !this.cover) {
    this.cover = this.cover_image
  } else if (this.cover && !this.cover_image) {
    this.cover_image = this.cover
  }

  // Resolve audio streaming URLs
  if (this.preview_url && !this.url) {
    this.url = this.preview_url
  } else if (this.url && !this.preview_url) {
    this.preview_url = this.url
  }
  if (this.audio_url && !this.url) {
    this.url = this.audio_url
  } else if (this.url && !this.audio_url) {
    this.audio_url = this.url
  }

  // Resolve popularity fields
  if (this.popularity_score && !this.popularity) {
    this.popularity = this.popularity_score
  } else if (this.popularity && !this.popularity_score) {
    this.popularity_score = this.popularity
  }

  // Resolve release year fields
  if (this.release_year && !this.releaseYear) {
    this.releaseYear = this.release_year
  } else if (this.releaseYear && !this.release_year) {
    this.release_year = this.releaseYear
  }

  // Resolve moods
  if (this.mood && (!this.moods || this.moods.length === 0)) {
    this.moods = [this.mood]
  } else if (this.moods && this.moods.length > 0 && !this.mood) {
    this.mood = this.moods[0]
  }

  // Resolve mood and emotion tags
  if (this.moods && this.moods.length > 0) {
    this.mood_tags = this.moods.map(m => m.toLowerCase())
    this.emotion_tags = this.moods.map(m => m.toLowerCase())
  } else if (this.mood) {
    this.mood_tags = [this.mood.toLowerCase()]
    this.emotion_tags = [this.mood.toLowerCase()]
  }

  // Resolve weather tags based on moods if empty
  if (!this.weather_tags || this.weather_tags.length === 0) {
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
      'stressed': ['rainy', 'stormy', 'cold'],
      'angry': ['stormy', 'windy', 'hot']
    }
    
    const tags = new Set()
    if (this.moods && this.moods.length > 0) {
      this.moods.forEach(m => {
        const moodsList = weatherMap[m.toLowerCase()] || []
        moodsList.forEach(w => tags.add(w))
      })
    } else if (this.mood) {
      const moodsList = weatherMap[this.mood.toLowerCase()] || []
      moodsList.forEach(w => tags.add(w))
    }
    this.weather_tags = Array.from(tags)
  }
})

// Indexing for high-performance search queries
songSchema.index(
  { title: 'text', artist: 'text', album: 'text', singer: 'text' },
  { language_override: 'none' }
)
songSchema.index({ mood: 1 })
songSchema.index({ genre: 1 })
songSchema.index({ language: 1 })
songSchema.index({ provider_song_id: 1 })
// Removed duplicate index; unique constraint now on field definition
songSchema.index({ popularity: -1 })
songSchema.index({ source: 1 })
songSchema.index({ 'audio_features.valence': 1 })
songSchema.index({ 'audio_features.energy': 1 })

module.exports = mongoose.models.Song || mongoose.model('Song', songSchema)
