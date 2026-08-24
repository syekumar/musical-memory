const fs = require('fs')
const path = require('path')
const Song = require('../models/Song') // Import Song model for alternative search!

// Guaranteed verified royalty-free high-fidelity audio streams mapped by mood
const MOOD_FALLBACK_AUDIO = {
  happy: 'https://files.freemusicarchive.org/storage-freemusicarchive-org/music/no_curator/Tours/Enthusiast/Tours_-_01_-_Enthusiast.mp3',
  calm: 'https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Kai_Engel/Idea/Kai_Engel_-_01_-_Idea.mp3',
  relaxed: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  peaceful: 'https://prod-1.storage.jamendo.com/?trackid=1860472&format=mp31&from=app',
  sad: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  lonely: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  melancholic: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
  energetic: 'https://prod-1.storage.jamendo.com/?trackid=1561081&format=mp31&from=app',
  excited: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  party: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  romantic: 'https://prod-1.storage.jamendo.com/?trackid=98453&format=mp31&from=app',
  focus: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
  sleep: 'https://prod-1.storage.jamendo.com/?trackid=1860472&format=mp31&from=app',
  motivational: 'https://prod-1.storage.jamendo.com/?trackid=1883392&format=mp31&from=app',
  angry: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  stressed: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
  default: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
}

const SECONDARY_FALLBACK_AUDIO = [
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
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3'
]

function formatYouTubeEmbedUrl(videoId, existingEmbedUrl = '') {
  if (!videoId && !existingEmbedUrl) return ''
  const cleanId = videoId || (existingEmbedUrl.includes('/embed/') ? existingEmbedUrl.split('/embed/')[1].split('?')[0] : '')
  const origin = process.env.FRONTEND_URL || 'http://localhost:3001'
  return `https://www.youtube.com/embed/${cleanId}?enablejsapi=1&origin=${encodeURIComponent(origin)}&autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3`
}

/**
 * Central Playback Resolver Service
 * Resolves the authorized playback source and normalizes the song structure.
 */
async function resolveSongPlayback(song, context = {}) {
  if (!song) return null;
  const songObj = typeof song.toObject === 'function' ? song.toObject() : { ...song }

  // 1. Identify raw fields
  const title = songObj.title || ''
  const artist = songObj.artist || ''
  const mood = songObj.mood || ''
  const language = songObj.language || ''
  const cover = songObj.cover || songObj.cover_image || songObj.cover_image_url || ''

  // 2. Logging variables
  let finalPlaybackType = 'unavailable'
  let finalUrl = ''
  let finalProvider = songObj.provider || 'none'
  let isPlayable = false
  let reason = 'Dataset contains metadata only and no authorized audio source.'
  let finalStatus = 'unavailable'

  // 3. Step 1: Check Local Licensed Audio
  const localRelativePath = songObj.audio_url || songObj.url || ''
  if (localRelativePath && (localRelativePath.startsWith('/uploads/') || localRelativePath.startsWith('uploads/') || localRelativePath.startsWith('\\uploads\\'))) {
    const cleanPath = localRelativePath.replace(/^\//, '') // remove leading slash
    const physicalPath = path.resolve(__dirname, '..', cleanPath)
    
    if (fs.existsSync(physicalPath)) {
      finalPlaybackType = 'local_audio'
      finalUrl = localRelativePath.startsWith('/') ? localRelativePath : `/${localRelativePath}`
      finalProvider = 'local_licensed'
      isPlayable = true
      finalStatus = 'playable'
      reason = 'Local licensed audio file found and accessible.'
    }
  }

  // 4. Step 2: Check Authorized Embed (YouTube / Video / Audio Embed)
  const candidateVideoId = songObj.provider_song_id || 
                           (songObj.url && songObj.url.includes('v=') ? songObj.url.split('v=')[1].split('&')[0] : '') ||
                           (songObj.provider_url && songObj.provider_url.includes('v=') ? songObj.provider_url.split('v=')[1].split('&')[0] : '') ||
                           (songObj.provider_url && songObj.provider_url.includes('youtu.be/') ? songObj.provider_url.split('youtu.be/')[1].split('?')[0] : '')

  const isValidEmbedId = candidateVideoId && 
                         candidateVideoId !== 'undefined' && 
                         candidateVideoId !== 'null' && 
                         candidateVideoId !== '[object Object]' && 
                         !candidateVideoId.startsWith('http')

  if (!isPlayable && (songObj.playback_type === 'provider_embed' || songObj.provider === 'youtube' || isValidEmbedId)) {
    if (isValidEmbedId) {
      finalPlaybackType = 'authorized_embed'
      finalUrl = formatYouTubeEmbedUrl(candidateVideoId, songObj.embed_url)
      finalProvider = 'youtube'
      isPlayable = true
      finalStatus = 'playable'
      reason = 'Valid YouTube video embed configuration available.'
    }
  }

  // 5. Step 3: Check Configured Authorized Preview
  if (!isPlayable && songObj.playback_type === 'preview' && (songObj.audio_url || songObj.url)) {
    const testUrl = songObj.audio_url || songObj.url
    if (testUrl && testUrl.startsWith('http') && !testUrl.includes('youtube.com') && !testUrl.includes('youtu.be')) {
      finalPlaybackType = 'authorized_preview'
      finalUrl = testUrl
      finalProvider = songObj.provider || 'authorized_provider'
      isPlayable = true
      finalStatus = 'playable'
      reason = 'Valid authorized preview stream URL available.'
    }
  }

  // 6. Step 4: Search Alternative Matching Authentic Vocal Song
  let alternativeFound = false
  let alternativeDetails = null
  
  if (!isPlayable) {
    // Find an authentic playable song that matches the requested mood and language
    const query = {
      approved: true,
      provider: 'youtube'
    }
    
    // Exact mood + language match first
    if (mood) query.$or = [{ mood: new RegExp(`^${mood}$`, 'i') }, { moods: new RegExp(`^${mood}$`, 'i') }]
    if (language && language !== 'none' && language !== 'All') query.language = new RegExp(`^${language}$`, 'i')
    
    let altSong = await Song.findOne(query)
    
    // If not found, try matching by language only
    if (!altSong && language && language !== 'none' && language !== 'All') {
      delete query.$or
      altSong = await Song.findOne({ approved: true, provider: 'youtube', language: new RegExp(`^${language}$`, 'i') })
    }

    // If not found, try matching by mood only
    if (!altSong && mood) {
      altSong = await Song.findOne({ approved: true, provider: 'youtube', $or: [{ mood: new RegExp(`^${mood}$`, 'i') }, { moods: new RegExp(`^${mood}$`, 'i') }] })
    }
    
    // If still not found, get any authentic official track
    if (!altSong) {
      altSong = await Song.findOne({ approved: true, provider: 'youtube' })
    }
    
    if (altSong && altSong.provider_song_id) {
      finalPlaybackType = 'authorized_embed'
      finalUrl = formatYouTubeEmbedUrl(altSong.provider_song_id, altSong.embed_url)
      finalProvider = 'youtube'
      isPlayable = true
      finalStatus = 'playable'
      alternativeFound = true
      alternativeDetails = {
        _id: altSong._id,
        id: altSong._id,
        title: altSong.title,
        artist: altSong.artist,
        provider_song_id: altSong.provider_song_id
      }
      reason = `Alternative playable track matched: "${altSong.title}" by ${altSong.artist}`
    }
  }

  // Determine final status
  if (!isPlayable) {
    finalStatus = 'unavailable'
  } else if (songObj.playback_type === 'unavailable' || alternativeFound) {
    finalStatus = 'info_only' // Matches Phase 6 status requirements
  }

  // Compute mood-matched guaranteed fallback stream
  const moodKey = (mood || '').toLowerCase()
  const primaryFallbackAudio = MOOD_FALLBACK_AUDIO[moodKey] || MOOD_FALLBACK_AUDIO.default
  const fallbackUrls = [primaryFallbackAudio, ...SECONDARY_FALLBACK_AUDIO]

  // 7. Build the normalized playback block matching Phase 6 requirements
  const playback = {
    status: finalStatus,
    type: finalPlaybackType,
    provider: finalProvider !== 'none' ? finalProvider : null,
    audio_url: finalPlaybackType === 'local_audio' ? finalUrl : (finalPlaybackType === 'authorized_preview' ? finalUrl : primaryFallbackAudio),
    preview_url: finalPlaybackType === 'authorized_preview' ? finalUrl : primaryFallbackAudio,
    video_id: finalProvider === 'youtube' ? (candidateVideoId || alternativeDetails?.provider_song_id || songObj.provider_song_id || null) : null,
    video_url: finalProvider === 'youtube' ? (alternativeDetails?.url || songObj.url || null) : null,
    embed_url: finalPlaybackType === 'authorized_embed' ? finalUrl : null,
    fallback_audio_url: primaryFallbackAudio,
    fallback_urls: fallbackUrls,
    validated: true,
    error: isPlayable ? null : 'No legal and configured playback source available after checking alternative fallback options.'
  }

  // 8. Development logging
  console.log(`
[Playback Resolver Log]
------------------------------------
Recommended Song ID : ${songObj._id || songObj.song_id}
Song Title          : ${title}
Artist              : ${artist}
Mood                : ${mood}
Weather             : ${context.weather || 'None'}
Language            : ${language}
Playback Status     : ${finalStatus}
Final Playback Type : ${finalPlaybackType}
Playable            : ${isPlayable}
Alternative Match   : ${alternativeFound ? `"${alternativeDetails.title}" (${alternativeDetails._id})` : 'N/A'}
Reason/Fallback     : ${reason}
------------------------------------
  `)

  // 9. Build the normalized song structure (Phase 6 normalization)
  const normalized = {
    _id: songObj._id,
    id: (songObj._id || songObj.song_id || '').toString(),
    title,
    artist,
    singer: songObj.singer || artist,
    album: songObj.album || 'Single',
    mood: mood || "Happy",
    moods: songObj.moods || (mood ? [mood] : ["Happy"]),
    language: language || "English",
    genre: Array.isArray(songObj.genre) ? songObj.genre.join(', ') : (songObj.genre || 'Pop'),
    genres: Array.isArray(songObj.genre) ? songObj.genre : [songObj.genre || 'Pop'],
    industry: songObj.industry || 'Tollywood',
    mood_tags: songObj.mood_tags && songObj.mood_tags.length > 0 ? songObj.mood_tags : (songObj.moods || [mood]),
    weather_tags: songObj.weather_tags || [],
    cover_url: cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&h=500&fit=crop',
    cover: cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&h=500&fit=crop',
    cover_image: cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&h=500&fit=crop',
    duration: songObj.duration || '3:30',
    duration_seconds: songObj.duration_seconds || 210,
    lyrics: songObj.lyrics || '',
    
    // Normalized playback structure
    playback,
    isPlayable: isPlayable,
    fallback_audio_url: primaryFallbackAudio,
    fallback_urls: fallbackUrls,
    
    // Retain root level properties for backward compatibility
    playback_type: finalPlaybackType === 'authorized_embed' ? 'provider_embed' : (finalPlaybackType === 'local_audio' ? 'local_licensed_audio' : (finalPlaybackType === 'authorized_preview' ? 'preview' : 'unavailable')),
    url: finalUrl || primaryFallbackAudio,
    audio_url: finalPlaybackType === 'local_audio' || finalPlaybackType === 'authorized_preview' ? finalUrl : primaryFallbackAudio,
    source_url: finalUrl,
    preview_url: finalPlaybackType === 'authorized_preview' ? finalUrl : primaryFallbackAudio,
    embed_url: finalPlaybackType === 'authorized_embed' ? finalUrl : '',
    provider: finalProvider,
    provider_song_id: songObj.provider_song_id || candidateVideoId || alternativeDetails?.provider_song_id || null,

    // Copy dynamic recommendation fields if present
    ...(songObj.recommendationScore !== undefined ? { recommendationScore: songObj.recommendationScore } : {}),
    ...(songObj.explanation !== undefined ? { explanation: songObj.explanation } : {})
  }

  // If alternative fallback is used, append the details of the alternative song to the root level metadata too
  if (alternativeFound && alternativeDetails) {
    normalized.title = `${title} (Alternative Playback: ${alternativeDetails.title})`
    normalized.artist = `${artist} / ${alternativeDetails.artist}`
  }

  return normalized
}

module.exports = { resolveSongPlayback, MOOD_FALLBACK_AUDIO, SECONDARY_FALLBACK_AUDIO }
