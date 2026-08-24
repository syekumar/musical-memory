const mongoose = require('mongoose')
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '../.env') })
const Song = require('../models/Song')
const { searchSongOnYouTube } = require('../services/youtubeSearchService')

const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/moodmusic_db'

async function refreshAllSongs() {
  try {
    console.log('Connecting to MongoDB...')
    await mongoose.connect(MONGO_URI)
    console.log('MongoDB connected.')

    const songs = await Song.find({ approved: true })
    console.log(`Found ${songs.length} approved songs to check and refresh...`)

    let updatedCount = 0

    for (let i = 0; i < songs.length; i++) {
      const song = songs[i]
      console.log(`[${i + 1}/${songs.length}] Searching YouTube for: "${song.title}" - "${song.artist}"...`)

      try {
        // Force live search for each song
        const result = await searchSongOnYouTube({
          title: song.title,
          artist: song.artist,
          album: song.album,
          language: song.language,
          forceSearch: true
        })

        if (result && result.videoId) {
          song.provider = 'youtube'
          song.provider_song_id = result.videoId
          song.playback_type = 'provider_embed'
          song.url = result.videoUrl
          song.embed_url = result.embedUrl
          await song.save()
          console.log(`  -> Updated: ${song.title} => https://www.youtube.com/watch?v=${result.videoId}`)
          updatedCount++
        } else {
          console.log(`  -> No video ID found for ${song.title}`)
        }
      } catch (err) {
        console.warn(`  -> Error processing ${song.title}:`, err.message)
      }

      // Small delay to prevent rate limits
      await new Promise(r => setTimeout(r, 200))
    }

    console.log(`\nSuccessfully refreshed and verified ${updatedCount} songs in MongoDB!`)
    process.exit(0)
  } catch (err) {
    console.error('Error during refresh:', err)
    process.exit(1)
  }
}

refreshAllSongs()
