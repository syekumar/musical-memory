const Song = require('../models/Song')
const Favorite = require('../models/Favorite')
const History = require('../models/History')

/**
 * Advanced Recommendation Engine Service
 * Calculates recommendations based on user profiles, preferences, and play history.
 * 
 * Formula:
 * Recommendation Score = Mood Match (40) + Genre Match (20) + Artist Match (15) + Language Match (15) + Industry Match (10) + Likes (10)
 * Penalties: Repeats penalty if played in the last 15 songs.
 */
async function getRecommendations(user, { mood, weather, timeOfDay, language, languages, genre, genres, artist, artists, industry, industries, limit = 30 } = {}) {
  // 1. Fetch preferences from user object (support defaults if empty, override with options if passed)
  const isExplicitLanguageRequested = Boolean(language || (languages && languages.length > 0))
  let preferredLanguages = ['Telugu', 'Hindi', 'English', 'Tamil', 'Punjabi', 'Malayalam', 'Kannada']
  if (languages && Array.isArray(languages) && languages.length > 0) {
    preferredLanguages = languages
  } else if (language && language !== 'All' && language !== 'none') {
    preferredLanguages = [language]
  } else if (user?.preferredLanguages && user.preferredLanguages.length > 0) {
    preferredLanguages = user.preferredLanguages
  }

  const langQuery = (isExplicitLanguageRequested && preferredLanguages.length > 0) 
    ? { language: { $in: preferredLanguages.map(l => new RegExp(`^${l}$`, 'i')) } } 
    : {}

  let favoriteGenres = user?.favoriteGenres || []
  if (genres && Array.isArray(genres)) {
    favoriteGenres = genres
  } else if (genre && genre !== 'All') {
    favoriteGenres = [genre]
  }

  let favoriteArtists = user?.favoriteArtists || []
  if (artists && Array.isArray(artists)) {
    favoriteArtists = artists
  } else if (artist) {
    favoriteArtists = [artist]
  }

  let preferredIndustries = user?.preferredIndustries || []
  if (industries && Array.isArray(industries)) {
    preferredIndustries = industries
  } else if (industry && industry !== 'All') {
    preferredIndustries = [industry]
  }

  // 2. Fetch User liked song IDs
  let likedSongIds = []
  if (user && user._id) {
    const favs = await Favorite.find({ user: user._id })
    likedSongIds = favs.map(f => f.songId.toString())
  }

  // 3. Fetch User listening history (limit to last 50)
  let recentPlayedIds = []
  if (user && user._id) {
    const historyLogs = await History.find({ user: user._id })
      .sort({ playedAt: -1 })
      .limit(50)
    recentPlayedIds = historyLogs.map(h => h.song.toString())
  }

  // 4. Time-of-day matching rules
  let timeMoods = []
  if (timeOfDay) {
    const hr = parseInt(timeOfDay.split(':')[0]) || new Date().getHours()
    if (hr >= 5 && hr < 12) timeMoods = ['Happy', 'Energetic']
    else if (hr >= 12 && hr < 17) timeMoods = ['Relaxed', 'Stressed']
    else if (hr >= 17 && hr < 22) timeMoods = ['Relaxed', 'Romantic']
    else timeMoods = ['Relaxed', 'Sad']
  }

  // 5. Query Candidate Songs using Priority-Based Fallback Hierarchy (Mood and/or Weather)
  let candidates = []
  
  if (mood || weather) {
    const moodReg = mood ? new RegExp(`^${mood}$`, 'i') : null
    const weatherReg = weather ? new RegExp(`^${weather}$`, 'i') : null

    // Base query conditions matching exact requested mood/weather
    const queryConditions = { approved: true, ...langQuery }
    const orConditions = []
    if (mood) {
      orConditions.push({ mood: { $regex: moodReg } })
      orConditions.push({ moods: { $regex: moodReg } })
      orConditions.push({ mood_tags: { $regex: moodReg } })
    }
    if (weather) {
      orConditions.push({ weather_tags: { $regex: weatherReg } })
    }
    queryConditions.$or = orConditions

    const playableCondition = {
      approved: true,
      provider: 'youtube',
      provider_song_id: { $exists: true, $nin: ['', null, 'undefined'] }
    }

    // Priority 1: Exact Mood/Weather + Lang + Playable (real vocal/video tracks)
    candidates = await Song.find({
      ...queryConditions,
      ...playableCondition
    }).sort({ popularity: -1 }).limit(200)

    // Priority 2: Similar Mood/Weather + Lang + Playable
    if (candidates.length < 30) {
      const similarOrs = []
      if (mood) {
        const moodGroups = {
          'happy': ['happy', 'excited', 'energetic', 'party', 'motivational'],
          'excited': ['happy', 'excited', 'energetic', 'party', 'motivational'],
          'energetic': ['happy', 'excited', 'energetic', 'party', 'motivational'],
          'party': ['happy', 'excited', 'energetic', 'party', 'motivational'],
          'motivational': ['happy', 'excited', 'energetic', 'party', 'motivational'],
          'calm': ['calm', 'relaxed', 'peaceful', 'sleep', 'focus'],
          'relaxed': ['calm', 'relaxed', 'peaceful', 'sleep', 'focus'],
          'peaceful': ['calm', 'relaxed', 'peaceful', 'sleep', 'focus'],
          'sleep': ['calm', 'relaxed', 'peaceful', 'sleep', 'focus'],
          'focus': ['calm', 'relaxed', 'peaceful', 'sleep', 'focus'],
          'sad': ['sad', 'lonely', 'melancholic', 'stressed', 'calm'],
          'lonely': ['sad', 'lonely', 'melancholic', 'stressed', 'calm'],
          'melancholic': ['sad', 'lonely', 'melancholic', 'stressed', 'calm'],
          'stressed': ['sad', 'lonely', 'melancholic', 'stressed', 'calm', 'angry'],
          'angry': ['angry', 'stressed', 'energetic']
        }
        
        const similarMoods = moodGroups[mood.toLowerCase()] || [mood.toLowerCase()]
        const similarMoodRegs = similarMoods.map(m => new RegExp(`^${m}$`, 'i'))
        similarOrs.push({ mood: { $in: similarMoodRegs } })
        similarOrs.push({ moods: { $in: similarMoodRegs } })
      }
      if (weather) {
        const weatherGroups = {
          'sunny': ['sunny', 'hot', 'windy'],
          'hot': ['sunny', 'hot', 'windy'],
          'windy': ['sunny', 'hot', 'windy', 'cloudy', 'stormy'],
          'cloudy': ['cloudy', 'windy', 'cold'],
          'cold': ['cloudy', 'cold', 'windy', 'rainy', 'snowy'],
          'rainy': ['rainy', 'cold', 'stormy', 'snowy'],
          'stormy': ['rainy', 'stormy', 'cold', 'windy'],
          'snowy': ['snowy', 'cold', 'rainy']
        }
        const similarWeathers = weatherGroups[weather.toLowerCase()] || [weather.toLowerCase()]
        const similarWeatherRegs = similarWeathers.map(w => new RegExp(`^${w}$`, 'i'))
        similarOrs.push({ weather_tags: { $in: similarWeatherRegs } })
      }

      const p2Candidates = await Song.find({
        ...playableCondition,
        ...langQuery,
        $or: similarOrs
      }).sort({ popularity: -1 }).limit(200 - candidates.length)

      const existingIds = new Set(candidates.map(c => c._id.toString()))
      p2Candidates.forEach(song => {
        if (!existingIds.has(song._id.toString())) {
          candidates.push(song)
        }
      })
    }

    // Priority 3: Lang + Genre + Playable
    if (candidates.length < 30 && favoriteGenres.length > 0) {
      const genreRegs = favoriteGenres.map(g => new RegExp(`^${g}$`, 'i'))
      const p3Candidates = await Song.find({
        ...playableCondition,
        ...langQuery,
        genre: { $in: genreRegs }
      }).sort({ popularity: -1 }).limit(200 - candidates.length)

      const existingIds = new Set(candidates.map(c => c._id.toString()))
      p3Candidates.forEach(song => {
        if (!existingIds.has(song._id.toString())) {
          candidates.push(song)
        }
      })
    }

    // Priority 4: If explicit language was requested, find ANY playable song in that language first
    if (candidates.length < 30 && isExplicitLanguageRequested) {
      const p4LangCandidates = await Song.find({
        ...playableCondition,
        ...langQuery
      }).sort({ popularity: -1 }).limit(200 - candidates.length)

      const existingIds = new Set(candidates.map(c => c._id.toString()))
      p4LangCandidates.forEach(song => {
        if (!existingIds.has(song._id.toString())) {
          candidates.push(song)
        }
      })
    }

    // Priority 4.5: Mood/Weather + Any Lang + Playable (ONLY if no explicit language was requested)
    if (candidates.length < 30 && !isExplicitLanguageRequested) {
      const p4Candidates = await Song.find({
        ...playableCondition,
        $or: orConditions
      }).sort({ popularity: -1 }).limit(200 - candidates.length)

      const existingIds = new Set(candidates.map(c => c._id.toString()))
      p4Candidates.forEach(song => {
        if (!existingIds.has(song._id.toString())) {
          candidates.push(song)
        }
      })
    }
  }

  // Priority 5: Fallback default / popular playable songs within language
  if (candidates.length < 30) {
    const fallbackPlayable = await Song.find({
      approved: true,
      provider: 'youtube',
      provider_song_id: { $exists: true, $nin: ['', null, 'undefined'] },
      ...langQuery
    })
      .sort({ popularity: -1 })
      .limit(200 - candidates.length)

    const existingIds = new Set(candidates.map(c => c._id.toString()))
    fallbackPlayable.forEach(song => {
      if (!existingIds.has(song._id.toString())) {
        candidates.push(song)
      }
    })
  }

  // If we still need candidates, retrieve top popular real songs globally
  if (candidates.length === 0) {
    candidates = await Song.find({
      approved: true,
      provider: 'youtube',
      provider_song_id: { $exists: true, $nin: ['', null, 'undefined'] }
    }).sort({ popularity: -1 }).limit(30)
  }

  // 6. Score Candidate Tracks
  const scored = candidates.map(song => {
    let score = 0
    const explanations = []

    // A. Mood Match (40 pts)
    const matchesMoodField = mood && song.mood && song.mood.toLowerCase() === mood.toLowerCase();
    const matchesMoodsArray = mood && song.moods && song.moods.some(m => m.toLowerCase() === mood.toLowerCase());
    const matchesMoodTagsArray = mood && song.mood_tags && song.mood_tags.some(m => m.toLowerCase() === mood.toLowerCase());

    if (matchesMoodField || matchesMoodsArray || matchesMoodTagsArray) {
      score += 40
      explanations.push(`matches your mood (${mood})`)
    } else if (timeMoods.some(tm => (song.mood && song.mood.toLowerCase() === tm.toLowerCase()) || (song.moods && song.moods.some(m => m.toLowerCase() === tm.toLowerCase())))) {
      score += 20
      explanations.push(`fits your time-of-day vibe`)
    }

    // A2. Weather Match (30 pts)
    if (weather && song.weather_tags && song.weather_tags.some(w => w.toLowerCase() === weather.toLowerCase())) {
      score += 30
      explanations.push(`fits the weather (${weather})`)
    }

    // B. Genre Preference (20 pts)
    if (song.genre) {
      const matchesGenre = favoriteGenres.some(g => g.toLowerCase() === song.genre.toLowerCase())
      if (matchesGenre) {
        score += 20
        explanations.push(`is in your favorite genre (${song.genre})`)
      }
    }

    // C. Artist Match (15 pts)
    if (song.artist) {
      const matchesArtist = favoriteArtists.some(a => a.toLowerCase() === song.artist.toLowerCase())
      if (matchesArtist) {
        score += 15
        explanations.push(`is by your favorite artist (${song.artist})`)
      }
    }

    // D. Language Match (15 pts)
    if (song.language) {
      const matchesLang = preferredLanguages.some(l => l.toLowerCase() === song.language.toLowerCase())
      if (matchesLang) {
        score += 15
        explanations.push(`is in your preferred language (${song.language})`)
      }
    }

    // E. Industry Match (10 pts)
    if (song.industry) {
      const matchesIndustry = preferredIndustries.some(i => i.toLowerCase() === song.industry.toLowerCase())
      if (matchesIndustry) {
        score += 10
        explanations.push(`matches your industry preference (${song.industry})`)
      }
    }

    // F. Audio Feature Mood Affinity Bonus (10 pts max — for Spotify CSV songs)
    // Uses the continuous audio feature values to give a score bonus when the
    // song's audio profile strongly matches the requested mood.
    if (mood && song.audio_features) {
      const af = song.audio_features
      const v  = af.valence         ?? null
      const e  = af.energy          ?? null
      const d  = af.danceability    ?? null
      const ac = af.acousticness    ?? null

      const moodLower = mood.toLowerCase()
      let afBonus = 0

      if ((moodLower === 'happy' || moodLower === 'energetic') && v !== null && e !== null) {
        afBonus = Math.round(((v + e) / 2) * 10)
      } else if ((moodLower === 'sad' || moodLower === 'calm') && v !== null && e !== null) {
        afBonus = Math.round(((1 - v + 1 - e) / 2) * 10)
      } else if ((moodLower === 'relaxed' || moodLower === 'peaceful') && e !== null && ac !== null) {
        afBonus = Math.round(((1 - e + ac) / 2) * 10)
      } else if ((moodLower === 'party' || moodLower === 'excited') && d !== null && e !== null) {
        afBonus = Math.round(((d + e) / 2) * 10)
      } else if (moodLower === 'angry' && v !== null && e !== null) {
        afBonus = Math.round(((1 - v + e) / 2) * 10)
      }

      if (afBonus > 0) {
        score += Math.min(afBonus, 10)
        if (afBonus >= 7) explanations.push(`audio profile strongly fits this mood`)
      }
    }

    // G. User Preference / Liked (10 pts)
    if (likedSongIds.includes(song._id.toString())) {
      score += 10
      explanations.push(`you liked this song`)
    }

    // H. Real Vocal Music / Official Playable Source Boost (50 pts)
    // Ensures real hit songs with official singers and videos always rank above generic loops
    const isRealOfficialTrack = song.provider === 'youtube' || 
                                song.playback_type === 'provider_embed' || 
                                (song.provider_song_id && !song.provider_song_id.startsWith('http') && song.provider_song_id !== 'undefined')
    if (isRealOfficialTrack) {
      score += 50
      explanations.push(`official vocal track with verified playback`)
    }

    // Popularity boost — using 0–100 scale
    if (song.popularity > 0) {
      score += Math.min(10, song.popularity / 10)
    }

    // G. Listening History Penalty (Avoid repetition)
    const lastPlayedIndex = recentPlayedIds.indexOf(song._id.toString())
    if (lastPlayedIndex !== -1) {
      if (lastPlayedIndex < 15) {
        score -= 30 // Heavy penalty if played very recently
      } else {
        score -= 15 // Moderate penalty for historical tracks
      }
    }

    // Generate clear, readable explanations
    let explanationString = 'Recommended because it is trending today'
    if (explanations.length > 0) {
      const parts = [...explanations]
      parts[0] = parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
      explanationString = parts.join(', ')
    }

    return {
      song,
      score,
      explanation: explanationString
    }
  })

  // 7. Sort and Limit Results
  scored.sort((a, b) => b.score - a.score)
  
  return scored.slice(0, limit).map(item => {
    const songObj = item.song.toObject()
    
    if (mood) {
      songObj.mood = mood
    }

    return {
      ...songObj,
      recommendationScore: item.score,
      explanation: item.explanation
    }
  })
}

module.exports = { getRecommendations }
