const Song = require('../models/Song')

// In-memory cache for fast repeat searches
const searchCache = new Map()

// Priority record labels and official keywords for score ranking
const OFFICIAL_CHANNELS = [
  'vevo', 'official', 'records', 'music', 't-series', 'sonymusic', 'aditya music',
  'lahari music', 'zee music company', 'saregama', 'speed records', 'warner records',
  'universal music', 'geffen records', 'interscope', 'atlantic records', 'columbia records',
  'yash raj films', 'think music', 'madhura audio', 'svf music', 'tips official', 'tseries'
]

const PENALIZED_TERMS = ['cover', 'karaoke', 'reaction', 'parody', 'tutorial', 'bass boosted', '8d audio', 'slowed', 'reverb', '10 hours', 'review']

/**
 * Clean and build accurate YouTube search query
 */
function buildSearchQuery(song = {}) {
  const title = (song.title || '').trim()
  const artist = (song.artist || song.singer || '').trim()
  const album = (song.album || '').trim()

  if (!title && !artist) return 'Popular Official Music Video'

  // Remove file extensions or unwanted metadata strings from title
  let cleanTitle = title.replace(/\.(mp3|wav|flac|m4a|aac)$/i, '').trim()

  // Base query with title and artist
  let query = cleanTitle
  if (artist && !cleanTitle.toLowerCase().includes(artist.toLowerCase())) {
    query += ` ${artist}`
  }

  // Append official audio tag to target authentic original song
  query += ' official audio'

  return query.trim()
}

/**
 * Format YouTube embed URL safely
 */
function formatEmbedUrl(videoId) {
  if (!videoId) return ''
  const origin = process.env.APP_URL || process.env.FRONTEND_URL || 'http://localhost:3001'
  return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${encodeURIComponent(origin)}&autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3`
}

/**
 * Score and rank YouTube search candidate results
 */
function rankCandidate(item, title, artist) {
  let score = 0
  const videoTitle = (item.title || item.snippet?.title || '').toLowerCase()
  const channelTitle = (item.channelTitle || item.snippet?.channelTitle || '').toLowerCase()
  const lowerTitle = (title || '').toLowerCase()
  const lowerArtist = (artist || '').toLowerCase()

  // 1. Matches target song title (+40 pts)
  if (lowerTitle && videoTitle.includes(lowerTitle)) {
    score += 40
  }

  // 2. Matches target artist (+30 pts)
  if (lowerArtist && (videoTitle.includes(lowerArtist) || channelTitle.includes(lowerArtist))) {
    score += 30
  }

  // 3. Official Channel / Label match (+25 pts)
  if (OFFICIAL_CHANNELS.some(c => channelTitle.includes(c) || videoTitle.includes(c))) {
    score += 25
  }

  // 4. Official audio / video tag match (+20 pts)
  if (videoTitle.includes('official audio') || videoTitle.includes('official video') || videoTitle.includes('official music video') || videoTitle.includes('topic')) {
    score += 20
  }

  // 5. Penalize covers/reactions (-50 pts)
  if (PENALIZED_TERMS.some(term => videoTitle.includes(term) && !lowerTitle.includes(term))) {
    score -= 50
  }

  return score
}

/**
 * Scrape YouTube HTML search results as a fallback when no API key is available
 */
async function scrapeYouTubeResults(query) {
  try {
    const encodedQuery = encodeURIComponent(query)
    const url = `https://www.youtube.com/results?search_query=${encodedQuery}`
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    })

    if (!response.ok) {
      throw new Error(`YouTube search returned HTTP ${response.status}`)
    }

    const html = await response.text()

    // 1. Parse ytInitialData JSON if present
    const jsonMatch = html.match(/ytInitialData\s*=\s*({.+?});<\/script>/)
    if (jsonMatch && jsonMatch[1]) {
      try {
        const data = JSON.parse(jsonMatch[1])
        const contents = data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents || []

        const candidates = []
        for (const item of contents) {
          const videoRenderer = item.videoRenderer
          if (videoRenderer && videoRenderer.videoId) {
            const vidId = videoRenderer.videoId
            const vTitle = videoRenderer.title?.runs?.[0]?.text || ''
            const vChannel = videoRenderer.ownerText?.runs?.[0]?.text || ''
            candidates.push({
              videoId: vidId,
              title: vTitle,
              channelTitle: vChannel
            })
          }
        }

        if (candidates.length > 0) {
          return candidates
        }
      } catch (jsonErr) {
        console.warn('[YouTube Scraper] JSON parse warning:', jsonErr.message)
      }
    }

    // 2. Regex fallback for /watch?v=VIDEO_ID
    const videoIdMatches = html.match(/\/watch\?v=([a-zA-Z0-9_-]{11})/g)
    if (videoIdMatches && videoIdMatches.length > 0) {
      const uniqueIds = [...new Set(videoIdMatches.map(m => m.replace('/watch?v=', '')))]
      return uniqueIds.slice(0, 5).map(id => ({ videoId: id, title: query, channelTitle: '' }))
    }

    return []
  } catch (err) {
    console.warn('[YouTube Scraper] Fallback error:', err.message)
    return []
  }
}

/**
 * Search YouTube Data API v3
 */
async function searchViaDataApi(query, apiKey) {
  try {
    const encodedQuery = encodeURIComponent(query)
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=6&q=${encodedQuery}&key=${apiKey}`
    
    const response = await fetch(url)
    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}))
      console.warn('[YouTube Data API] HTTP Error:', response.status, errBody)
      return null
    }

    const data = await response.json()
    if (data && data.items && data.items.length > 0) {
      return data.items.map(item => ({
        videoId: item.id?.videoId,
        title: item.snippet?.title,
        channelTitle: item.snippet?.channelTitle,
        description: item.snippet?.description,
        thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url
      })).filter(item => Boolean(item.videoId))
    }
    return []
  } catch (err) {
    console.warn('[YouTube Data API] Fetch error:', err.message)
    return null
  }
}

/**
 * Main Reusable YouTube Search Function
 * @param {Object} song - Complete song metadata { title, artist, album, language, etc. }
 * @returns {Promise<Object>} Search & Playback Details
 */
async function searchSongOnYouTube(song = {}) {
  const query = buildSearchQuery(song)
  const fallbackSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`

  // 1. Check in-memory cache if not forced
  const cacheKey = query.toLowerCase()
  if (!song.forceSearch && searchCache.has(cacheKey)) {
    const cached = searchCache.get(cacheKey)
    console.log(`[YouTube Search] Cache hit for "${query}": ${cached.videoId}`)
    return cached
  }

  // 2. Search via YouTube Data API v3 if key configured
  const apiKey = process.env.YOUTUBE_API_KEY || process.env.VITE_YOUTUBE_API_KEY
  let candidates = null

  if (apiKey && apiKey.trim() !== '' && apiKey !== 'YOUR_YOUTUBE_API_KEY') {
    candidates = await searchViaDataApi(query, apiKey)
  }

  // 4. If no API key or API call failed, use intelligent scraper
  if (!candidates || candidates.length === 0) {
    candidates = await scrapeYouTubeResults(query)
  }

  // 5. If candidates found, rank and select top result
  if (candidates && candidates.length > 0) {
    const scoredCandidates = candidates.map(c => ({
      ...c,
      score: rankCandidate(c, song.title, song.artist)
    }))

    scoredCandidates.sort((a, b) => b.score - a.score)
    const bestMatch = scoredCandidates[0]

    if (bestMatch && bestMatch.videoId) {
      const result = {
        success: true,
        found: true,
        query,
        videoId: bestMatch.videoId,
        videoUrl: `https://www.youtube.com/watch?v=${bestMatch.videoId}`,
        embedUrl: formatEmbedUrl(bestMatch.videoId),
        fallbackSearchUrl,
        title: bestMatch.title || song.title,
        channelTitle: bestMatch.channelTitle || song.artist,
        artist: song.artist,
        source: apiKey ? 'youtube_data_api' : 'youtube_scraper'
      }

      // Save to cache
      searchCache.set(cacheKey, result)

      // Async update MongoDB record if songId exists
      if (song._id || song.id) {
        Song.findByIdAndUpdate(song._id || song.id, {
          provider: 'youtube',
          provider_song_id: bestMatch.videoId,
          playback_type: 'provider_embed',
          url: result.videoUrl,
          embed_url: result.embedUrl
        }).catch(() => {})
      }

      console.log(`[YouTube Search] Successfully resolved "${query}" -> https://www.youtube.com/watch?v=${bestMatch.videoId}`)
      return result
    }
  }

  // 6. If no direct videoId extracted, provide safe YouTube search redirect
  console.warn(`[YouTube Search] Direct video ID not found for "${query}". Providing direct search URL.`)
  const fallbackResult = {
    success: true,
    found: false,
    query,
    videoId: null,
    videoUrl: fallbackSearchUrl,
    embedUrl: null,
    fallbackSearchUrl,
    title: song.title,
    artist: song.artist,
    message: 'No direct video embed found. You can open and play this song directly on YouTube.',
    source: 'fallback_search_url'
  }

  return fallbackResult
}

module.exports = {
  searchSongOnYouTube,
  buildSearchQuery,
  formatEmbedUrl
}
