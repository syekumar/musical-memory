const mongoose = require('mongoose')
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '../.env') })
const Song = require('../models/Song')

async function inspectSongs() {
  await mongoose.connect(process.env.MONGODB_URI)
  
  const total = await Song.countDocuments()
  const realYouTube = await Song.countDocuments({ provider: 'youtube' })
  const soundHelix = await Song.countDocuments({ 
    $or: [
      { url: { $regex: 'soundhelix', $options: 'i' } }, 
      { audio_url: { $regex: 'soundhelix', $options: 'i' } }
    ] 
  })
  const syntheticArtists = await Song.countDocuments({ 
    artist: { 
      $in: [
        'Acoustic Guru', 'Lofi Dreamer', 'Synthwave Engine', 
        'Brass Collective', 'Mellow Vibe', 'Retro Future', 
        'Zen Master', 'Symphony Project', 'Vocal Muse', 'The Beatmakers'
      ] 
    } 
  })
  
  console.log('Total songs:', total)
  console.log('Real YouTube songs:', realYouTube)
  console.log('SoundHelix dummy tracks:', soundHelix)
  console.log('Synthetic dummy artist tracks:', syntheticArtists)
  
  // Sample dummy track titles
  const dummySamples = await Song.find({
    artist: { 
      $in: [
        'Acoustic Guru', 'Lofi Dreamer', 'Synthwave Engine', 
        'Brass Collective', 'Mellow Vibe', 'Retro Future', 
        'Zen Master', 'Symphony Project', 'Vocal Muse', 'The Beatmakers'
      ] 
    }
  }).limit(5).select('title artist language url')
  console.log('Sample dummy tracks:', dummySamples)

  await mongoose.disconnect()
}

inspectSongs().catch(console.error)
