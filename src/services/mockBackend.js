import rawSongsCatalog from '../data/songsCatalog.json'

// Normalize songs catalog with consistent _id and properties
export const SONGS_CATALOG = rawSongsCatalog.map((s, idx) => ({
  ...s,
  _id: s._id || s.song_id || `catalog_song_${idx + 1}`,
  id: s._id || s.song_id || `catalog_song_${idx + 1}`,
  cover: s.cover || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&h=500&fit=crop',
  playback_type: s.playback_type || 'provider_embed',
  provider: s.provider || 'youtube',
  provider_song_id: s.provider_song_id || 'fSZc3ZpjGg4',
  popularity: s.popularity || 85,
  approved: s.approved !== false
}))

const DEFAULT_LANGUAGES = ['Telugu', 'Hindi', 'Tamil', 'Punjabi', 'English', 'Malayalam', 'Kannada']
const DEFAULT_MOODS = ['Happy', 'Sad', 'Relaxed', 'Angry', 'Energetic', 'Romantic', 'Party', 'Calm']
const DEFAULT_INDUSTRIES = ['Tollywood', 'Bollywood', 'Kollywood', 'Pollywood', 'Hollywood']
const DEFAULT_GENRES = ['Melody', 'Folk', 'Pop', 'Rock', 'Classical', 'Hip-Hop', 'EDM', 'Soul']

// Helper storage getters/setters
const getStored = (key, fallback) => {
  if (typeof window === 'undefined') return fallback
  try {
    const data = localStorage.getItem(key)
    return data ? JSON.parse(data) : fallback
  } catch {
    return fallback
  }
}

const setStored = (key, val) => {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch (err) {
    console.warn('[mockBackend] storage save error', err)
  }
}

// Generate standard mock user
const createMockUser = (fields = {}) => {
  const name = fields.name || 'Mood User'
  const username = fields.username || (fields.email ? fields.email.split('@')[0] : 'mood_listener')
  return {
    _id: fields._id || `user_${Date.now()}`,
    name,
    username,
    email: fields.email || `${username}@moodmusic.com`,
    phone: fields.phone || '+919876543210',
    role: fields.role || (username.toLowerCase() === 'admin' ? 'admin' : 'user'),
    preferredLanguages: fields.preferredLanguages || ['Telugu', 'Hindi'],
    preferredGenres: fields.preferredGenres || ['Melody', 'Folk', 'Pop'],
    favoriteArtists: fields.favoriteArtists || ['Sid Sriram', 'Arijit Singh', 'Anirudh Ravichander'],
    createdAt: new Date().toISOString()
  }
}

/**
 * Client-Side Standalone Mock Backend Request Handler
 * Simulates full API capabilities in memory & localStorage without network dependencies
 */
export async function handleMockRequest(config) {
  const method = (config.method || 'get').toLowerCase()
  const rawUrl = config.url || ''
  
  // Clean url to remove base URL if present
  let url = rawUrl
  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const parsed = new URL(url)
      url = parsed.pathname + parsed.search
    } catch {
      // fallback
    }
  }
  // Strip '/api' prefix if present
  if (url.startsWith('/api/')) {
    url = url.substring(4)
  } else if (url.startsWith('/api')) {
    url = url.substring(4)
  }

  // Parse path and query parameters
  const [path, queryString] = url.split('?')
  const query = new URLSearchParams(queryString || '')
  
  let body = {}
  if (config.data) {
    try {
      body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
    } catch {
      body = config.data
    }
  }

  // Artificial ultra-fast network delay (30ms for responsiveness)
  await new Promise(r => setTimeout(r, 40))

  // ==========================================
  // AUTH ROUTES
  // ==========================================
  
  // 1. Health check
  if (path === '/auth/health/auth' || path === '/health') {
    return {
      status: 200,
      data: {
        success: true,
        environment: 'standalone-offline',
        database: { connected: true, type: 'localStorage' },
        googleOAuth: { configured: true, clientIdLoaded: true }
      }
    }
  }

  // 2. Standard Login
  if (path === '/auth/login' && method === 'post') {
    const identifier = (body.identifier || body.email || body.username || '').trim().toLowerCase()
    const users = getStored('mood_all_users', [])
    let user = users.find(u => 
      u.email?.toLowerCase() === identifier || 
      u.username?.toLowerCase() === identifier || 
      u.phone === identifier
    )

    if (!user) {
      // Create user on the fly for seamless offline experience
      user = createMockUser({
        username: identifier || 'user',
        email: identifier.includes('@') ? identifier : `${identifier || 'user'}@moodmusic.com`,
        role: identifier === 'admin' ? 'admin' : 'user'
      })
      users.push(user)
      setStored('mood_all_users', users)
    }

    const token = `mock_jwt_token_${Date.now()}`
    return {
      status: 200,
      data: {
        success: true,
        token,
        user,
        message: 'Logged in successfully (Offline Mode)'
      }
    }
  }

  // 3. Register
  if (path === '/auth/register' && method === 'post') {
    const users = getStored('mood_all_users', [])
    const newUser = createMockUser({
      name: body.name || 'New Listener',
      email: (body.email || '').toLowerCase(),
      username: (body.username || '').toLowerCase(),
      phone: body.phone || '',
      role: body.username?.toLowerCase() === 'admin' ? 'admin' : 'user'
    })
    
    users.push(newUser)
    setStored('mood_all_users', users)
    const token = `mock_jwt_token_${Date.now()}`

    return {
      status: 201,
      data: {
        success: true,
        token,
        user: newUser,
        message: 'Registration successful (Offline Mode)'
      }
    }
  }

  // 4. Phone Send OTP
  if (path === '/auth/phone/send-otp' && method === 'post') {
    const otp = '123456'
    sessionStorage.setItem('mood_phone_otp', otp)
    return {
      status: 200,
      data: {
        success: true,
        mock: true,
        otp,
        message: `[Dev Mode] Verification code: ${otp}`
      }
    }
  }

  // 5. Phone Verify OTP
  if (path === '/auth/phone/verify-otp' && method === 'post') {
    const phone = body.phone || '+919876543210'
    const users = getStored('mood_all_users', [])
    let user = users.find(u => u.phone === phone)
    if (!user) {
      user = createMockUser({
        name: 'Mobile User',
        username: `phone_${phone.replace(/\D/g, '').slice(-4)}`,
        phone,
        email: `phone_${phone.replace(/\D/g, '').slice(-6)}@moodmusic.com`
      })
      users.push(user)
      setStored('mood_all_users', users)
    }

    const token = `mock_jwt_token_${Date.now()}`
    return {
      status: 200,
      data: {
        success: true,
        token,
        user,
        message: 'Phone verified successfully'
      }
    }
  }

  // 6. Email Send OTP
  if (path === '/auth/email/send-otp' && method === 'post') {
    const otp = '123456'
    sessionStorage.setItem('mood_email_otp', otp)
    return {
      status: 200,
      data: {
        success: true,
        mock: true,
        otp,
        message: `[Dev Mode] Verification code: ${otp}`
      }
    }
  }

  // 7. Email Verify OTP
  if (path === '/auth/email/verify-otp' && method === 'post') {
    const email = (body.email || 'user@moodmusic.com').toLowerCase()
    const users = getStored('mood_all_users', [])
    let user = users.find(u => u.email?.toLowerCase() === email)
    if (!user) {
      const username = email.split('@')[0]
      user = createMockUser({
        name: username.charAt(0).toUpperCase() + username.slice(1),
        username,
        email
      })
      users.push(user)
      setStored('mood_all_users', users)
    }

    const token = `mock_jwt_token_${Date.now()}`
    return {
      status: 200,
      data: {
        success: true,
        token,
        user,
        message: 'Email verified successfully'
      }
    }
  }

  // 8. Google OAuth / Mock Google Login
  if (path === '/auth/google-login' && method === 'post') {
    const email = (body.email || 'demo_google@moodmusic.com').toLowerCase()
    const name = body.name || 'Google User'
    const users = getStored('mood_all_users', [])
    let user = users.find(u => u.email?.toLowerCase() === email)
    if (!user) {
      user = createMockUser({
        name,
        username: email.split('@')[0],
        email,
        googleId: body.googleId || `g_${Date.now()}`
      })
      users.push(user)
      setStored('mood_all_users', users)
    }

    const token = `mock_jwt_token_${Date.now()}`
    return {
      status: 200,
      data: {
        success: true,
        token,
        user,
        requiresVerification: false,
        message: 'Google login successful'
      }
    }
  }

  // 9. Forgot / Reset password
  if (path === '/auth/forgot-password' && method === 'post') {
    return {
      status: 200,
      data: { success: true, message: 'Password reset link sent (Offline Mode)' }
    }
  }
  if (path.startsWith('/auth/reset-password') && method === 'post') {
    return {
      status: 200,
      data: { success: true, message: 'Password updated successfully' }
    }
  }

  // ==========================================
  // METADATA ROUTES
  // ==========================================
  if (path === '/languages') return { status: 200, data: DEFAULT_LANGUAGES }
  if (path === '/moods') return { status: 200, data: DEFAULT_MOODS }
  if (path === '/industries') return { status: 200, data: DEFAULT_INDUSTRIES }
  if (path === '/genres') return { status: 200, data: DEFAULT_GENRES }

  // ==========================================
  // MUSIC & SEARCH ROUTES
  // ==========================================
  
  // 1. Search / Catalog songs with filtering & pagination
  if (path === '/music/search') {
    const q = (query.get('q') || '').trim().toLowerCase()
    const mood = query.get('mood') || ''
    const language = query.get('language') || ''
    const industry = query.get('industry') || ''
    const genre = query.get('genre') || ''
    const page = parseInt(query.get('page') || '1', 10)
    const limit = parseInt(query.get('limit') || '12', 10)

    let filtered = SONGS_CATALOG.filter(s => {
      if (mood && !s.moods?.some(m => m.toLowerCase() === mood.toLowerCase()) && s.mood?.toLowerCase() !== mood.toLowerCase()) {
        return false
      }
      if (language && s.language?.toLowerCase() !== language.toLowerCase()) {
        return false
      }
      if (industry && s.industry?.toLowerCase() !== industry.toLowerCase()) {
        return false
      }
      if (genre && s.genre?.toLowerCase() !== genre.toLowerCase()) {
        return false
      }
      if (q) {
        const text = `${s.title} ${s.artist} ${s.singer || ''} ${s.album || ''} ${s.lyrics || ''} ${s.genre || ''}`.toLowerCase()
        return text.includes(q)
      }
      return true
    })

    const total = filtered.length
    const pages = Math.max(1, Math.ceil(total / limit))
    const startIdx = (page - 1) * limit
    const songs = filtered.slice(startIdx, startIdx + limit)

    return {
      status: 200,
      data: {
        songs,
        pagination: {
          page,
          limit,
          total,
          pages
        }
      }
    }
  }

  // 2. Songs by mood / list
  if (path === '/music/songs') {
    const mood = query.get('mood') || ''
    const language = query.get('language') || ''
    const limit = parseInt(query.get('limit') || '12', 10)
    const page = parseInt(query.get('page') || '1', 10)

    let filtered = SONGS_CATALOG
    if (mood) {
      filtered = filtered.filter(s => 
        s.moods?.some(m => m.toLowerCase() === mood.toLowerCase()) || 
        s.mood?.toLowerCase() === mood.toLowerCase()
      )
    }
    if (language) {
      filtered = filtered.filter(s => s.language?.toLowerCase() === language.toLowerCase())
    }

    const total = filtered.length
    const pages = Math.max(1, Math.ceil(total / limit))
    const startIdx = (page - 1) * limit
    const songs = filtered.slice(startIdx, startIdx + limit)

    return {
      status: 200,
      data: {
        songs,
        pagination: { page, limit, total, pages }
      }
    }
  }

  // 3. Personalized AI Recommendations
  if (path === '/music/recommend' && method === 'post') {
    const mood = (body.mood || 'Happy').toLowerCase()
    const language = (body.language || '').toLowerCase()
    const limit = parseInt(body.limit || '12', 10)

    // Score songs based on mood and language match
    const scored = SONGS_CATALOG.map(song => {
      let score = song.popularity || 70
      const matchesMood = song.moods?.some(m => m.toLowerCase() === mood) || song.mood?.toLowerCase() === mood
      if (matchesMood) score += 50
      if (language && song.language?.toLowerCase() === language) score += 30
      return { song, score }
    })

    scored.sort((a, b) => b.score - a.score)
    const recommendations = scored.slice(0, limit).map(item => item.song)

    return {
      status: 200,
      data: recommendations
    }
  }

  // 4. Trending songs
  if (path === '/music/trending') {
    const language = (query.get('language') || '').toLowerCase()
    const limit = parseInt(query.get('limit') || '12', 10)

    let list = [...SONGS_CATALOG]
    if (language) {
      const langMatches = list.filter(s => s.language?.toLowerCase() === language)
      if (langMatches.length > 0) list = langMatches
    }

    list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    const songs = list.slice(0, limit)

    return {
      status: 200,
      data: { songs }
    }
  }

  // 5. Favorites
  if (path === '/music/favorites') {
    if (method === 'get') {
      const favIds = getStored('mood_favorites', [])
      const favSongs = SONGS_CATALOG.filter(s => favIds.includes(s._id) || favIds.includes(s.song_id))
      return {
        status: 200,
        data: favSongs
      }
    }
  }

  if (path === '/music/favorites/toggle' && method === 'post') {
    const songId = body.songId
    let favIds = getStored('mood_favorites', [])
    let isFavorite = false

    if (favIds.includes(songId)) {
      favIds = favIds.filter(id => id !== songId)
      isFavorite = false
    } else {
      favIds.push(songId)
      isFavorite = true
    }

    setStored('mood_favorites', favIds)
    return {
      status: 200,
      data: {
        success: true,
        isFavorite,
        favorites: favIds
      }
    }
  }

  // 6. History
  if (path === '/music/history') {
    if (method === 'get') {
      const historyIds = getStored('mood_history', [])
      const historySongs = historyIds.map(id => SONGS_CATALOG.find(s => s._id === id || s.song_id === id)).filter(Boolean)
      return {
        status: 200,
        data: historySongs
      }
    }
    if (method === 'post') {
      const songId = body.songId || body.song?._id || body.song?.song_id
      if (songId) {
        let historyIds = getStored('mood_history', [])
        historyIds = [songId, ...historyIds.filter(id => id !== songId)].slice(0, 30)
        setStored('mood_history', historyIds)
      }
      return { status: 200, data: { success: true } }
    }
  }

  // 7. Mood Logs
  if (path === '/music/moods/log' && method === 'post') {
    let logs = getStored('mood_logs', [])
    const newLog = {
      _id: `mood_${Date.now()}`,
      mood: body.mood || 'Happy',
      confidence: body.confidence || 0.95,
      detectionMethod: body.detectionMethod || 'face',
      weather: body.weather || 'Clear',
      timestamp: new Date().toISOString()
    }
    logs = [newLog, ...logs].slice(0, 50)
    setStored('mood_logs', logs)
    return { status: 200, data: { success: true, log: newLog } }
  }

  if (path === '/music/moods/history' && method === 'get') {
    const logs = getStored('mood_logs', [
      { _id: '1', mood: 'Happy', confidence: 0.95, timestamp: new Date(Date.now() - 3600000).toISOString() },
      { _id: '2', mood: 'Relaxed', confidence: 0.88, timestamp: new Date(Date.now() - 86400000).toISOString() }
    ])
    return { status: 200, data: logs }
  }

  // 8. Playlists
  if (path === '/music/playlists') {
    if (method === 'get') {
      const playlists = getStored('mood_playlists', [
        {
          _id: 'pl_1',
          name: 'Vibe Favourites',
          description: 'Top tracks for unwinding',
          mood: 'Relaxed',
          isPublic: true,
          songs: SONGS_CATALOG.slice(0, 6)
        },
        {
          _id: 'pl_2',
          name: 'High Energy Party',
          description: 'Pump-up beats and bangers',
          mood: 'Energetic',
          isPublic: true,
          songs: SONGS_CATALOG.slice(1, 7)
        }
      ])
      return { status: 200, data: playlists }
    }

    if (method === 'post') {
      let playlists = getStored('mood_playlists', [])
      const newPlaylist = {
        _id: `pl_${Date.now()}`,
        name: body.name || 'New Playlist',
        description: body.description || '',
        mood: body.mood || 'Happy',
        isPublic: body.isPublic !== false,
        songs: []
      }
      playlists.push(newPlaylist)
      setStored('mood_playlists', playlists)
      return { status: 201, data: newPlaylist }
    }
  }

  if (path === '/music/playlists/public' && method === 'get') {
    const playlists = getStored('mood_playlists', [
      {
        _id: 'pl_1',
        name: 'Vibe Favourites',
        description: 'Top tracks for unwinding',
        mood: 'Relaxed',
        isPublic: true,
        songs: SONGS_CATALOG.slice(0, 6)
      },
      {
        _id: 'pl_2',
        name: 'High Energy Party',
        description: 'Pump-up beats and bangers',
        mood: 'Energetic',
        isPublic: true,
        songs: SONGS_CATALOG.slice(1, 7)
      }
    ])
    return { status: 200, data: playlists.filter(p => p.isPublic) }
  }

  if (path.startsWith('/music/playlists/')) {
    const id = path.replace('/music/playlists/', '').split('/')[0]
    let playlists = getStored('mood_playlists', [])
    let pl = playlists.find(p => p._id === id)

    if (path.endsWith('/songs') && method === 'post') {
      const songId = body.songId
      const targetSong = SONGS_CATALOG.find(s => s._id === songId || s.song_id === songId)
      if (pl && targetSong) {
        pl.songs = pl.songs || []
        if (!pl.songs.some(s => s._id === targetSong._id)) {
          pl.songs.push(targetSong)
          setStored('mood_playlists', playlists)
        }
      }
      return { status: 200, data: { success: true, playlist: pl } }
    }

    if (method === 'delete') {
      playlists = playlists.filter(p => p._id !== id)
      setStored('mood_playlists', playlists)
      return { status: 200, data: { success: true } }
    }

    if (pl) return { status: 200, data: pl }
  }

  // 9. YouTube Search API Resolver
  if (path === '/music/youtube-search' && method === 'post') {
    const songId = body.songId
    const song = SONGS_CATALOG.find(s => s._id === songId || s.song_id === songId) || body.song
    const videoId = song?.provider_song_id || 'fSZc3ZpjGg4'
    return {
      status: 200,
      data: {
        success: true,
        found: true,
        videoId,
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1`,
        fallbackSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(body.title || 'Mood Music')}`,
        title: body.title || song?.title,
        artist: body.artist || song?.artist
      }
    }
  }

  // 10. User Profile
  if (path === '/users/profile') {
    if (method === 'get') {
      const user = getStored('mood_user', createMockUser())
      return { status: 200, data: user }
    }
    if (method === 'put') {
      let user = getStored('mood_user', createMockUser())
      user = { ...user, ...body }
      setStored('mood_user', user)
      return { status: 200, data: { success: true, user } }
    }
  }

  // 11. Stats / Admin
  if (path === '/music/stats') {
    return {
      status: 200,
      data: {
        totalSongs: SONGS_CATALOG.length,
        totalUsers: 1420,
        totalPlays: 28540,
        activeStreams: 34,
        moods: [
          { mood: 'Happy', count: 24 },
          { mood: 'Relaxed', count: 18 },
          { mood: 'Energetic', count: 20 },
          { mood: 'Romantic', count: 14 }
        ]
      }
    }
  }

  // Default fallback for any unmatched route
  return {
    status: 200,
    data: { success: true, message: 'OK (Offline Mock)', results: [] }
  }
}
