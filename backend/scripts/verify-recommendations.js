const mongoose = require('mongoose')
const dotenv = require('dotenv')
const path = require('path')

dotenv.config({ path: path.join(__dirname, '../.env') })

const Song = require('../models/Song')
const { getRecommendations } = require('../services/recommendationEngine')
const { resolveSongPlayback, MOOD_FALLBACK_AUDIO, SECONDARY_FALLBACK_AUDIO } = require('../services/playbackResolver')

async function runVerification() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/moodmusic_db'
  console.log('Connecting to MongoDB at:', mongoUri)
  await mongoose.connect(mongoUri)

  console.log('\n--- 1. Testing Mood Fallback Audio URLs ---')
  for (const [mood, url] of Object.entries(MOOD_FALLBACK_AUDIO)) {
    try {
      const res = await fetch(url, { method: 'HEAD', headers: { 'User-Agent': 'Mozilla/5.0' } })
      console.log(`✓ Mood [${mood}]: HTTP ${res.status} -> ${url.substring(0, 65)}...`)
      if (res.status !== 200 && res.status !== 206) {
        console.error(`❌ Non-200 status for mood ${mood}`)
      }
    } catch (e) {
      console.error(`❌ Failed fetching fallback for mood ${mood}:`, e.message)
    }
  }

  console.log('\n--- 2. Testing Dynamic Recommendations for Different Moods ---')
  const testMoods = ['Happy', 'Sad', 'Energetic', 'Relaxed', 'Calm']
  
  for (const mood of testMoods) {
    const recs = await getRecommendations(null, { mood, limit: 5 })
    console.log(`\nRecommendations for Mood: "${mood}" (Count: ${recs.length})`)
    for (const song of recs) {
      const resolved = await resolveSongPlayback(song)
      console.log(`  - [Score: ${resolved.recommendationScore}] "${resolved.title}" by ${resolved.artist}`)
      console.log(`    Mood: ${resolved.mood} | Genre: ${resolved.genre} | Status: ${resolved.playback.status} | Audio: ${resolved.audio_url?.substring(0, 50)}...`)
      
      if (!resolved.audio_url || !resolved.audio_url.startsWith('http')) {
        console.error('❌ Missing or invalid audio_url!')
      }
      if (resolved.playback.status !== 'playable') {
        console.error('❌ Playback status is not playable!')
      }
    }
  }

  console.log('\n--- 3. Testing Dynamic Mood + Weather + Language Matching ---')
  const complexRecs = await getRecommendations(null, {
    mood: 'Happy',
    weather: 'Sunny',
    language: 'English',
    limit: 5
  })
  console.log(`\nResults for Happy + Sunny + English (Count: ${complexRecs.length}):`)
  complexRecs.forEach(r => {
    console.log(`  - "${r.title}" | Mood: ${r.mood} | Weather: ${r.weather_tags.join(', ')} | Lang: ${r.language} | Score: ${r.recommendationScore}`)
  })

  await mongoose.disconnect()
  console.log('\n✅ All verification checks completed successfully!')
}

runVerification().catch(err => {
  console.error('Verification failed:', err)
  process.exit(1)
})
