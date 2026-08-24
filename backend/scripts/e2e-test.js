/**
 * MoodMusic AI - Full End-to-End Feature Test
 * Tests every major feature via the API including playback fallback resolution.
 */
const http = require('http')
const mongoose = require('mongoose')
const path = require('path')
const dotenv = require('dotenv')
// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') })
dotenv.config({ path: path.join(__dirname, '../../.env') })

const TEST_PORT = 5066
const BASE = `http://localhost:${TEST_PORT}/api`

let server = null
let results = []
let adminToken = null, userToken = null
let testUserId = null, testPlaylistId = null, testSongId = null

const pass = (name, cat, detail, ms) => { results.push({ name, cat, passed: true, detail, ms }); console.log(`  \u2705 [${cat}] ${name} (${ms}ms)`) }
const fail = (name, cat, detail, ms) => { results.push({ name, cat, passed: false, detail, ms }); console.log(`  \u274c [${cat}] ${name} (${ms}ms) -- ${detail}`) }

async function req(method, path, body, token) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null
    const options = {
      hostname: 'localhost', port: TEST_PORT,
      path: `/api${path}`, method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
      }
    }
    const r = http.request(options, res => {
      let raw = ''
      res.on('data', c => raw += c)
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(raw) }) }
        catch { resolve({ status: res.statusCode, data: raw }) }
      })
    })
    r.on('error', e => resolve({ status: 0, data: { message: e.message } }))
    if (data) r.write(data)
    r.end()
  })
}

async function startServer() {
  const app = require('../../backend/server')
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/moodmusic_db')
  server = http.createServer(app)
  await new Promise(r => server.listen(TEST_PORT, r))
}

async function runTests() {
  console.log('\n\ud83c\udfb5 MoodMusic AI -- Full End-to-End Feature Tests\n' + '='.repeat(55))
  await startServer()
  console.log(`  \u2714  Test server bound to port ${TEST_PORT}\n`)

  // AUTH
  console.log('\ud83d\udccc AUTH & REGISTRATION')
  let t = Date.now()
  try {
    const uid = Date.now()
    const r = await req('POST', '/auth/register', { name: 'E2E User', username: `e2e_${uid}`, email: `e2e_${uid}@test.com`, password: 'E2ePass123!', confirmPassword: 'E2ePass123!' })
    testUserId = r.data.user?._id; userToken = r.data.token
    r.status === 201 && userToken ? pass('Register New User', 'Auth', `ID: ${testUserId}`, Date.now()-t) : fail('Register New User', 'Auth', `${r.status}: ${JSON.stringify(r.data)}`, Date.now()-t)
  } catch(e) { fail('Register New User', 'Auth', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r2 = await req('POST', '/auth/register', { name: 'W', username: `weak_${Date.now()}`, email: `w_${Date.now()}@t.com`, password: '123', confirmPassword: '123' })
    r2.status === 400 ? pass('Weak Password Rejected', 'Auth', 'Status 400', Date.now()-t) : fail('Weak Password Rejected', 'Auth', `Got ${r2.status}`, Date.now()-t)
  } catch(e) { fail('Weak Password Rejected', 'Auth', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('POST', '/auth/login', { identifier: 'user', password: 'password123' })
    userToken = r.data.token || userToken
    r.status === 200 && r.data.token ? pass('Login Valid Credentials', 'Auth', `Token OK`, Date.now()-t) : fail('Login Valid Credentials', 'Auth', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Login Valid Credentials', 'Auth', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('POST', '/auth/login', { identifier: 'user', password: 'wrongpass' })
    r.status === 401 || r.status === 400 ? pass('Wrong Password Rejected', 'Auth', `Status ${r.status}`, Date.now()-t) : fail('Wrong Password Rejected', 'Auth', `Got ${r.status}`, Date.now()-t)
  } catch(e) { fail('Wrong Password Rejected', 'Auth', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('POST', '/auth/login', { identifier: 'admin', password: 'admin123' })
    adminToken = r.data.token
    r.status === 200 && r.data.user?.role === 'admin' ? pass('Admin Login', 'Auth', `role: admin`, Date.now()-t) : fail('Admin Login', 'Auth', `${r.status} role: ${r.data.user?.role}`, Date.now()-t)
  } catch(e) { fail('Admin Login', 'Auth', e.message, Date.now()-t) }

  // CATALOG
  console.log('\n\ud83d\udccc MUSIC CATALOG & SEARCH')
  t = Date.now()
  try {
    const r = await req('GET', '/music/songs?page=1&limit=10')
    testSongId = r.data.songs?.[0]?._id
    r.status === 200 && r.data.songs?.length === 10 && r.data.pagination.total > 10000 ? pass('Song Pagination (10k catalog)', 'Catalog', `Total: ${r.data.pagination.total}`, Date.now()-t) : fail('Song Pagination', 'Catalog', `${r.status}, count: ${r.data.songs?.length}`, Date.now()-t)
  } catch(e) { fail('Song Pagination', 'Catalog', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('GET', '/music/search?q=Beautiful&limit=5')
    r.status === 200 && r.data.songs?.length > 0 ? pass('Song Search', 'Catalog', `${r.data.songs.length} results`, Date.now()-t) : fail('Song Search', 'Catalog', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Song Search', 'Catalog', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('GET', `/music/songs/${testSongId}`)
    r.status === 200 && r.data._id ? pass('Get Song By ID', 'Catalog', `"${r.data.title}"`, Date.now()-t) : fail('Get Song By ID', 'Catalog', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Get Song By ID', 'Catalog', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('GET', '/languages')
    r.status === 200 && Array.isArray(r.data) && r.data.length > 0 ? pass('Language Metadata List', 'Catalog', `${r.data.length} languages`, Date.now()-t) : fail('Language Metadata List', 'Catalog', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Language Metadata List', 'Catalog', e.message, Date.now()-t) }

  // PLAYBACK RESOLVER
  console.log('\n\ud83d\udccc PLAYBACK RESOLVER')
  t = Date.now()
  try {
    const r = await req('GET', '/music/songs?page=1&limit=20')
    const songs = r.data.songs || []
    const allHave = songs.every(s => s.playback && s.playback.status)
    const playable = songs.filter(s => s.playback?.status === 'playable' || s.playback?.status === 'info_only').length
    const unavail = songs.filter(s => s.playback?.status === 'unavailable').length
    allHave ? pass('Playback Block on All Songs', 'Playback', `playable/info_only: ${playable}/20, unavail: ${unavail}/20`, Date.now()-t) : fail('Playback Block on All Songs', 'Playback', 'Some songs missing playback', Date.now()-t)
  } catch(e) { fail('Playback Block on All Songs', 'Playback', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const Song = require('../../backend/models/Song')
    const yt = await Song.create({ title: 'E2E YT', artist: 'E2E', mood: 'Happy', genre: 'Pop', language: 'English', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', provider: 'youtube', provider_song_id: 'dQw4w9WgXcQ', playback_type: 'provider_embed', approved: true })
    const r = await req('GET', `/music/songs/${yt._id}`)
    await Song.findByIdAndDelete(yt._id)
    const ok = r.status === 200 && r.data.playback?.type === 'authorized_embed' && r.data.playback?.embed_url?.includes('dQw4w9WgXcQ')
    ok ? pass('YouTube Song: authorized_embed', 'Playback', `embed: ${r.data.playback?.embed_url}`, Date.now()-t) : fail('YouTube Song: authorized_embed', 'Playback', `type: ${r.data.playback?.type}`, Date.now()-t)
  } catch(e) { fail('YouTube Song: authorized_embed', 'Playback', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const Song = require('../../backend/models/Song')
    const meta = await Song.create({ title: 'E2E Meta', artist: 'Ghost', mood: 'Happy', genre: 'Pop', language: 'English', playback_type: 'unavailable', approved: true })
    const r = await req('GET', `/music/songs/${meta._id}`)
    await Song.findByIdAndDelete(meta._id)
    const ok = r.status === 200 && (r.data.playback?.status === 'info_only' || r.data.playback?.status === 'playable') && r.data.url
    ok ? pass('Metadata Song: Alternative Fallback', 'Playback', `status: ${r.data.playback?.status}, url exists: yes`, Date.now()-t) : fail('Metadata Song: Alternative Fallback', 'Playback', `status: ${r.data.playback?.status}, url: ${r.data.url}`, Date.now()-t)
  } catch(e) { fail('Metadata Song: Alternative Fallback', 'Playback', e.message, Date.now()-t) }

  // RECOMMENDATIONS
  console.log('\n\ud83d\udccc MOOD + WEATHER RECOMMENDATIONS')
  const moodWeatherPairs = [
    ['Happy','Sunny'],['Sad','Rainy'],['Angry','Stormy'],['Calm','Cloudy'],
    ['Relaxed','Windy'],['Energetic','Hot'],['Lonely','Snowy'],['Focused','Cold']
  ]
  for (const [mood, weather] of moodWeatherPairs) {
    t = Date.now()
    try {
      const r = await req('POST', '/music/recommend', { mood, weather }, userToken)
      const songs = r.data || []
      const allPlayable = songs.every(s => s.playback?.status === 'playable' || s.playback?.status === 'info_only')
      const noUnavail = !songs.some(s => s.playback?.status === 'unavailable')
      r.status === 200 && songs.length > 0 && allPlayable
        ? pass(`${mood} + ${weather}`, 'Rec', `${songs.length} tracks, no unavailable: ${noUnavail}`, Date.now()-t)
        : fail(`${mood} + ${weather}`, 'Rec', `${songs.length} tracks, unavail: ${songs.filter(s=>s.playback?.status==='unavailable').length}`, Date.now()-t)
    } catch(e) { fail(`${mood} + ${weather}`, 'Rec', e.message, Date.now()-t) }
  }

  // LANGUAGE RECOMMENDATIONS
  console.log('\n\ud83d\udccc LANGUAGE RECOMMENDATIONS')
  for (const lang of ['English','Hindi','Tamil','Telugu','Korean']) {
    t = Date.now()
    try {
      const r = await req('POST', '/music/recommend', { mood: 'Happy', language: lang }, userToken)
      const songs = r.data || []
      const allPlayable = songs.every(s => s.playback?.status === 'playable' || s.playback?.status === 'info_only')
      r.status === 200 ? pass(`Happy + ${lang}`, 'Lang', `${songs.length} tracks, allPlayable: ${allPlayable}`, Date.now()-t) : fail(`Happy + ${lang}`, 'Lang', `${r.status}`, Date.now()-t)
    } catch(e) { fail(`Happy + ${lang}`, 'Lang', e.message, Date.now()-t) }
  }

  // FAVORITES & PLAYLISTS
  console.log('\n\ud83d\udccc FAVORITES & PLAYLISTS')
  t = Date.now()
  try {
    const r = await req('POST', '/music/favorites/toggle', { songId: testSongId }, userToken)
    r.status === 200 && r.data.liked === true ? pass('Add to Favorites', 'User', `liked: true`, Date.now()-t) : fail('Add to Favorites', 'User', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Add to Favorites', 'User', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('GET', '/music/favorites', null, userToken)
    const songs = r.data || []
    const allHavePlayback = songs.every(s => s.playback)
    r.status === 200 && songs.length > 0 && allHavePlayback ? pass('Favorites: Playback Resolved', 'User', `${songs.length} favs`, Date.now()-t) : fail('Favorites: Playback Resolved', 'User', `count: ${songs.length}, hasPlayback: ${allHavePlayback}`, Date.now()-t)
  } catch(e) { fail('Favorites: Playback Resolved', 'User', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('POST', '/music/playlists', { name: 'E2E Playlist', description: 'test', isPublic: true }, userToken)
    testPlaylistId = r.data._id
    r.status === 201 && testPlaylistId ? pass('Create Playlist', 'User', `ID: ${testPlaylistId}`, Date.now()-t) : fail('Create Playlist', 'User', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Create Playlist', 'User', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('POST', `/music/playlists/${testPlaylistId}/songs`, { songId: testSongId }, userToken)
    const songs = r.data?.songs || []
    const allHavePlayback = songs.every(s => s.playback)
    r.status === 200 && songs.some(s => s._id?.toString() === testSongId?.toString()) ? pass('Add Song to Playlist', 'User', `Songs: ${songs.length}, playback: ${allHavePlayback}`, Date.now()-t) : fail('Add Song to Playlist', 'User', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Add Song to Playlist', 'User', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('GET', '/music/playlists/public', null, userToken)
    r.status === 200 && Array.isArray(r.data) ? pass('Public Playlists', 'User', `${r.data.length} found`, Date.now()-t) : fail('Public Playlists', 'User', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Public Playlists', 'User', e.message, Date.now()-t) }

  // ADMIN
  console.log('\n\ud83d\udccc ADMIN FEATURES')
  let adminSongId = null
  t = Date.now()
  try {
    const r = await req('POST', '/music/songs', { title: 'E2E Admin Song', artist: 'E2E', mood: 'Calm', genre: 'Pop', language: 'English', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', playback_type: 'preview' }, adminToken)
    adminSongId = r.data._id
    r.status === 201 && adminSongId ? pass('Admin Create Song', 'Admin', `"${r.data.title}", playback: ${r.data.playback?.type}`, Date.now()-t) : fail('Admin Create Song', 'Admin', `${r.status}: ${JSON.stringify(r.data)}`, Date.now()-t)
  } catch(e) { fail('Admin Create Song', 'Admin', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('POST', '/music/songs', { title: 'Hack', artist: 'h', mood: 'Angry', genre: 'Pop', language: 'English' }, userToken)
    r.status === 403 ? pass('RBAC: User Cannot Create Song', 'Admin', `Status 403`, Date.now()-t) : fail('RBAC: User Cannot Create Song', 'Admin', `Got ${r.status}`, Date.now()-t)
  } catch(e) { fail('RBAC: User Cannot Create Song', 'Admin', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('PUT', `/music/songs/${adminSongId}`, { title: 'E2E Admin Song Updated' }, adminToken)
    r.status === 200 && r.data.title === 'E2E Admin Song Updated' ? pass('Admin Update Song', 'Admin', `Title: ${r.data.title}`, Date.now()-t) : fail('Admin Update Song', 'Admin', `${r.status}, title: ${r.data.title}`, Date.now()-t)
  } catch(e) { fail('Admin Update Song', 'Admin', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('DELETE', `/music/songs/${adminSongId}`, null, adminToken)
    r.status === 200 ? pass('Admin Delete Song', 'Admin', `Deleted`, Date.now()-t) : fail('Admin Delete Song', 'Admin', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Admin Delete Song', 'Admin', e.message, Date.now()-t) }

  // PROFILE
  console.log('\n\ud83d\udccc USER PROFILE')
  t = Date.now()
  try {
    const r = await req('PUT', '/users/profile', { preferredLanguages: ['English', 'Hindi'], favoriteGenres: ['Pop'], isOnboarded: true }, userToken)
    r.status === 200 && r.data.user?.isOnboarded ? pass('Update Profile', 'Profile', `langs: ${r.data.user.preferredLanguages?.join(', ')}`, Date.now()-t) : fail('Update Profile', 'Profile', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Update Profile', 'Profile', e.message, Date.now()-t) }

  t = Date.now()
  try {
    const r = await req('GET', '/users/profile', null, userToken)
    r.status === 200 && r.data.user ? pass('Get Profile', 'Profile', `User: ${r.data.user.name}`, Date.now()-t) : fail('Get Profile', 'Profile', `${r.status}`, Date.now()-t)
  } catch(e) { fail('Get Profile', 'Profile', e.message, Date.now()-t) }

  // CLEANUP
  try {
    const User = require('../../backend/models/User')
    const Playlist = require('../../backend/models/Playlist')
    if (testUserId) await User.findByIdAndDelete(testUserId)
    if (testPlaylistId) await Playlist.findByIdAndDelete(testPlaylistId)
  } catch {}
  server.close()
  mongoose.disconnect()

  // SUMMARY
  const total = results.length
  const passed = results.filter(r => r.passed).length
  const failed = total - passed
  const pct = ((passed / total) * 100).toFixed(1)
  console.log('\n' + '='.repeat(55))
  console.log(`\ud83c\udf89 FULL TEST SUITE COMPLETE`)
  console.log(`   Total:  ${total}`)
  console.log(`   Passed: ${passed}  \u2705`)
  console.log(`   Failed: ${failed}  ${failed > 0 ? '\u274c' : ''}`)
  console.log(`   Score:  ${pct}%`)
  console.log('='.repeat(55))
  if (failed > 0) {
    console.log('\n\u26a0\ufe0f  FAILED TESTS:')
    results.filter(r => !r.passed).forEach(r => console.log(`   - [${r.cat}] ${r.name}: ${r.detail}`))
  }
  const cats = [...new Set(results.map(r => r.cat))]
  console.log('\n\ud83d\udcca BY CATEGORY:')
  cats.forEach(cat => {
    const cr = results.filter(r => r.cat === cat)
    const cp = cr.filter(r => r.passed).length
    console.log(`   ${cp === cr.length ? '\u2705' : '\u26a0\ufe0f '} ${cat}: ${cp}/${cr.length}`)
  })
  process.exit(failed > 0 ? 1 : 0)
}

runTests().catch(e => { console.error('Fatal:', e); process.exit(1) })
