const mongoose = require('mongoose')
const dotenv = require('dotenv')
const path = require('path')

dotenv.config({ path: path.resolve(__dirname, '../.env') })
const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/moodmusic_db'

async function cleanNulls() {
  console.log('Connecting to DB at:', uri)
  await mongoose.connect(uri)
  const Song = require('../models/Song')
  
  console.log('Unsetting null and empty string song_id on songs collection...')
  const res1 = await Song.updateMany(
    { $or: [{ song_id: null }, { song_id: '' }] },
    { $unset: { song_id: '' } }
  )
  console.log('song_id unset count:', res1.modifiedCount)

  console.log('Unsetting null and empty string spotify_id on songs collection...')
  const res2 = await Song.updateMany(
    { $or: [{ spotify_id: null }, { spotify_id: '' }] },
    { $unset: { spotify_id: '' } }
  )
  console.log('spotify_id unset count:', res2.modifiedCount)

  console.log('Dropping old indexes if they exist...')
  try { await Song.collection.dropIndex('song_id_1') } catch (e) { console.log('song_id_1 index not found or already dropped') }
  try { await Song.collection.dropIndex('spotify_id_1') } catch (e) { console.log('spotify_id_1 index not found or already dropped') }

  console.log('Re-syncing Song indexes...')
  await Song.syncIndexes()

  const updatedIndexes = await Song.collection.getIndexes()
  console.log('Updated indexes on songs collection:', Object.keys(updatedIndexes))

  await mongoose.disconnect()
  console.log('✅ Clean up completed successfully!')
}

cleanNulls().catch((err) => {
  console.error('Error during cleanup:', err)
  process.exit(1)
})
