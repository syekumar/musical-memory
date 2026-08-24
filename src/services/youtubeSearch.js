import api from './api'

/**
 * Clean & build YouTube search query string for any song
 */
export function getYouTubeQueryString(song = {}) {
  const title = (song.title || '').trim().replace(/\.(mp3|wav|flac|m4a|aac)$/i, '')
  const artist = (song.artist || song.singer || '').trim()

  if (!title && !artist) return 'Popular Official Music Video'

  let query = title
  if (artist && !title.toLowerCase().includes(artist.toLowerCase())) {
    query += ` ${artist}`
  }

  query += ' official audio'
  return query.trim()
}

/**
 * Generate safe direct YouTube search link
 */
export function getYouTubeSearchUrl(song = {}) {
  const query = getYouTubeQueryString(song)
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
}

/**
 * Open song in YouTube in a new tab
 */
export function openInYouTube(song = {}, directVideoUrl = null) {
  const url = directVideoUrl || 
    (song.playback?.video_url) ||
    (song.url && (song.url.includes('youtube.com') || song.url.includes('youtu.be')) ? song.url : null) ||
    (song.provider_song_id ? `https://www.youtube.com/watch?v=${song.provider_song_id}` : null) ||
    getYouTubeSearchUrl(song)

  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  return url
}

/**
 * Format embed URL
 */
export function formatYouTubeEmbedUrl(videoId) {
  if (!videoId) return ''
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001'
  return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${encodeURIComponent(origin)}&autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3`
}

/**
 * Reusable YouTube search resolver for any AI mood-generated song
 * @param {Object} song - Complete song metadata
 * @returns {Promise<Object>} Search result with videoId, embedUrl, videoUrl, fallbackSearchUrl
 */
export async function searchSongOnYouTube(song = {}) {
  const fallbackSearchUrl = getYouTubeSearchUrl(song)
  const existingVideoId = song.playback?.video_id || 
                          song.provider_song_id || 
                          (song.url && song.url.includes('v=') ? song.url.split('v=')[1].split('&')[0] : '')

  // 1. If song already has a valid videoId, return immediately
  if (existingVideoId && existingVideoId !== 'undefined' && !existingVideoId.startsWith('http')) {
    return {
      success: true,
      found: true,
      videoId: existingVideoId,
      videoUrl: `https://www.youtube.com/watch?v=${existingVideoId}`,
      embedUrl: formatYouTubeEmbedUrl(existingVideoId),
      fallbackSearchUrl,
      title: song.title,
      artist: song.artist
    }
  }

  // 2. Query backend YouTube Search API
  try {
    const res = await api.post('/music/youtube-search', {
      songId: song._id || song.id,
      title: song.title,
      artist: song.artist || song.singer,
      album: song.album,
      language: song.language,
      song
    })

    if (res.data && res.data.videoId) {
      return {
        success: true,
        found: true,
        videoId: res.data.videoId,
        videoUrl: res.data.videoUrl || `https://www.youtube.com/watch?v=${res.data.videoId}`,
        embedUrl: res.data.embedUrl || formatYouTubeEmbedUrl(res.data.videoId),
        fallbackSearchUrl: res.data.fallbackSearchUrl || fallbackSearchUrl,
        title: res.data.title || song.title,
        artist: res.data.artist || song.artist
      }
    }

    return {
      success: true,
      found: false,
      videoId: null,
      videoUrl: fallbackSearchUrl,
      embedUrl: null,
      fallbackSearchUrl,
      title: song.title,
      artist: song.artist
    }
  } catch (err) {
    console.warn('[YouTube Search Frontend Error]:', err.message)
    return {
      success: false,
      found: false,
      videoId: null,
      videoUrl: fallbackSearchUrl,
      embedUrl: null,
      fallbackSearchUrl,
      title: song.title,
      artist: song.artist
    }
  }
}
