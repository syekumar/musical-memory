/**
 * MoodMusic AI — Spotify CSV Dataset Import Script
 *
 * Imports unique songs from universal_top_spotify_songs.csv into MongoDB.
 *
 * ─── Key Design Decisions ────────────────────────────────────────────────────
 * • The CSV is a DAILY CHART SNAPSHOT file: each song appears ~84× for
 *   different countries/dates. We deduplicate in-memory by spotify_id,
 *   keeping the snapshot with the highest popularity score.
 * • Import is IDEMPOTENT: uses bulkWrite updateOne+upsert, so re-running
 *   never creates duplicate records.
 * • Streams the 498 MB file — never loads it entirely into memory.
 * • Songs are imported with playback_type='unavailable' because the CSV
 *   contains no audio URLs, preview links, or licensed streams.
 * • Mood tags are generated from audio features via moodClassifier.js.
 *
 * ─── Usage ───────────────────────────────────────────────────────────────────
 *   node backend/scripts/import-spotify-csv.js
 *   node backend/scripts/import-spotify-csv.js --csv "C:\path\to\file.csv"
 *   node backend/scripts/import-spotify-csv.js --dry-run
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') })

const fs        = require('fs')
const readline  = require('readline')
const path      = require('path')
const mongoose  = require('mongoose')

// ─── Parse CLI flags ─────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const csvFlagIdx = args.indexOf('--csv')
const isDryRun   = args.includes('--dry-run')

const DEFAULT_CSV = path.resolve(__dirname, '../data/universal_top_spotify_songs.csv')
const CSV_PATH    = csvFlagIdx !== -1 ? path.resolve(args[csvFlagIdx + 1]) : DEFAULT_CSV

// ─── Config ──────────────────────────────────────────────────────────────────
const BATCH_SIZE          = 200   // records per bulkWrite batch
const LOG_PROGRESS_EVERY  = 5000  // log a progress line every N unique songs

console.log(`
╔════════════════════════════════════════════════════════╗
║    MoodMusic AI — Spotify CSV Dataset Import Tool      ║
╚════════════════════════════════════════════════════════╝`)
console.log(`📂 CSV Path : ${CSV_PATH}`)
console.log(`🔄 Mode     : ${isDryRun ? 'DRY RUN (no DB writes)' : 'LIVE IMPORT'}`)
console.log(`📦 Batch    : ${BATCH_SIZE} records per write\n`)

if (!fs.existsSync(CSV_PATH)) {
  console.error(`❌ CSV file not found at: ${CSV_PATH}`)
  console.error('   Pass the correct path with: --csv "C:\\path\\to\\file.csv"')
  process.exit(1)
}

// ─── Models (loaded after .env is set) ───────────────────────────────────────
const Song = require('../models/Song')

// ─── Mood Classifier ─────────────────────────────────────────────────────────
const { classifyMood } = require('../services/moodClassifier')

// ─── Proper CSV parser (handles quoted commas correctly) ─────────────────────
function parseCsvLine(line) {
  const result = []
  let current  = ''
  let inQuotes = false
  let i = 0

  while (i < line.length) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped quote inside quoted field
        current += '"'
        i += 2
        continue
      }
      inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      result.push(current)
      current = ''
      i++
      continue
    } else {
      current += ch
    }
    i++
  }
  result.push(current)
  return result
}

// ─── Safe number parser ───────────────────────────────────────────────────────
function safeNum(val) {
  if (val === '' || val === null || val === undefined) return null
  const n = parseFloat(val)
  return isNaN(n) ? null : n
}

// ─── Safe integer parser ──────────────────────────────────────────────────────
function safeInt(val) {
  if (val === '' || val === null || val === undefined) return null
  const n = parseInt(val)
  return isNaN(n) ? null : n
}

// ─── Duration converter: ms → "M:SS" string ──────────────────────────────────
function msToDuration(ms) {
  if (!ms) return '3:00'
  const totalSec = Math.floor(ms / 1000)
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${min}:${sec.toString().padStart(2, '0')}`
}

// ─── Release year extractor ───────────────────────────────────────────────────
function extractYear(dateStr) {
  if (!dateStr) return null
  const match = dateStr.match(/^(\d{4})/)
  return match ? parseInt(match[1]) : null
}

// ─── Genre estimation from energy/danceability ────────────────────────────────
function estimateGenre(af = {}) {
  if (!af || (af.energy == null && af.danceability == null)) return 'Pop'
  const e = af.energy        ?? 0.5
  const d = af.danceability  ?? 0.5
  const ac = af.acousticness ?? 0
  const sp = af.speechiness  ?? 0

  if (sp > 0.4)        return 'Hip-Hop'
  if (ac > 0.6)        return 'Acoustic'
  if (e > 0.8 && d < 0.5) return 'Rock'
  if (d > 0.75)        return 'Dance/Electronic'
  if (e < 0.4)         return 'Ambient'
  return 'Pop'
}

// ─── Build a clean song record from a CSV row ─────────────────────────────────
function buildSongRecord(row, headers) {
  const get = (col) => (row[headers.indexOf(col)] ?? '').trim()

  const spotifyId    = get('spotify_id')
  const name         = get('name')
  const artists      = get('artists')
  const albumName    = get('album_name')
  const releaseDate  = get('album_release_date')
  const country      = get('country')
  const snapshotDate = get('snapshot_date')
  const popularityRaw = get('popularity')
  const isExplicit   = get('is_explicit').toLowerCase() === 'true'
  const durationMs   = safeInt(get('duration_ms'))
  const dailyRank    = safeInt(get('daily_rank'))

  // Audio features
  const af = {
    danceability:     safeNum(get('danceability')),
    energy:           safeNum(get('energy')),
    key:              safeInt(get('key')),
    loudness:         safeNum(get('loudness')),
    mode:             safeInt(get('mode')),
    speechiness:      safeNum(get('speechiness')),
    acousticness:     safeNum(get('acousticness')),
    instrumentalness: safeNum(get('instrumentalness')),
    liveness:         safeNum(get('liveness')),
    valence:          safeNum(get('valence')),
    tempo:            safeNum(get('tempo')),
    time_signature:   safeInt(get('time_signature'))
  }

  // Popularity: Spotify uses 0–100
  let popularity = safeInt(popularityRaw)
  if (popularity === null || popularity < 0) popularity = 0
  if (popularity > 100) popularity = 100

  // Duration
  const durString  = msToDuration(durationMs)
  const durSeconds = durationMs ? Math.floor(durationMs / 1000) : 180

  // Release year
  const releaseYear = extractYear(releaseDate)
  const releaseDateObj = releaseDate && /^\d{4}-\d{2}-\d{2}$/.test(releaseDate)
    ? new Date(releaseDate) : null

  // Mood classification from audio features
  const { primary: moodPrimary, moods } = classifyMood(af)

  // Genre estimation
  const genre = estimateGenre(af)

  // Primary artist (first in comma-separated list)
  const primaryArtist = artists ? artists.split(',')[0].trim() : 'Unknown Artist'

  return {
    spotifyId,
    name,
    artists,
    primaryArtist,
    albumName,
    releaseDate,
    country,
    snapshotDate,
    popularity,
    isExplicit,
    durationMs,
    durString,
    durSeconds,
    dailyRank,
    af,
    moodPrimary,
    moods,
    genre,
    releaseYear,
    releaseDateObj
  }
}

// ─── Build a MongoDB upsert operation from a deduplicated record ──────────────
function buildUpsertOp(rec) {
  return {
    updateOne: {
      filter: { spotify_id: rec.spotifyId },
      update: {
        $set: {
          // Core fields
          title:            rec.name,
          artist:           rec.primaryArtist,
          album:            rec.albumName || rec.name,
          spotify_id:       rec.spotifyId,
          source:           'spotify_csv',

          // Popularity
          popularity:       rec.popularity,
          popularity_score: rec.popularity,

          // Duration
          duration:         rec.durString,
          duration_seconds: rec.durSeconds,

          // Mood (overwrite with latest classification)
          mood:   rec.moodPrimary,
          moods:  rec.moods,

          // Genre
          genre:    rec.genre,
          language: 'none',
          industry: 'International',

          // Release
          release_year:  rec.releaseYear || 2020,
          releaseYear:   rec.releaseYear || 2020,
          release_date:  rec.releaseDateObj || undefined,

          // Flags
          explicit_content: rec.isExplicit,
          approved:         true,

          // Audio features object
          audio_features:   rec.af,

          // Playback — metadata only, no licensed audio in this dataset
          playback_type: 'unavailable',
          url: `https://open.spotify.com/track/${rec.spotifyId}`,
          source_url: `https://open.spotify.com/track/${rec.spotifyId}`,

          // Default cover placeholder
          cover: `https://picsum.photos/seed/${rec.spotifyId}/300/300`,
          cover_image: `https://picsum.photos/seed/${rec.spotifyId}/300/300`,
        },
        $setOnInsert: {
          // Only set on first insert
          likes:     0,
          playCount: 0,
          tags:      []
        },
        $addToSet: {
          chart_countries: rec.country || 'Global'
        }
      },
      upsert: true
    }
  }
}

// ─── Main import function ─────────────────────────────────────────────────────
async function runImport() {
  // ─ Connect DB ──────────────────────────────────────────────────────────────
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/moodmusic'
  if (!isDryRun) {
    console.log('🔌 Connecting to MongoDB...')
    await mongoose.connect(mongoUri)
    console.log(`✅ Connected: ${mongoose.connection.host}\n`)
  }

  // ─ Phase 1: Stream + Deduplicate ──────────────────────────────────────────
  console.log('📖 Phase 1: Streaming CSV and deduplicating by spotify_id...')
  const startRead = Date.now()
  let headers = []
  let totalCsvRows = 0
  let invalidRows  = 0
  let missingIdRows = 0
  let missingNameRows = 0

  // Map: spotify_id → best record (by highest popularity)
  const bestBySpotifyId = new Map()

  const fileStream = fs.createReadStream(CSV_PATH)
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity })

  for await (const rawLine of rl) {
    const line = rawLine.trim()
    if (!line) continue

    if (totalCsvRows === 0) {
      headers = parseCsvLine(line)
      totalCsvRows++
      continue
    }

    totalCsvRows++
    const row = parseCsvLine(line)

    if (row.length < headers.length / 2) {
      invalidRows++
      continue
    }

    const spotifyId = (row[headers.indexOf('spotify_id')] ?? '').trim()
    const name      = (row[headers.indexOf('name')]       ?? '').trim()

    if (!spotifyId) { missingIdRows++;   continue }
    if (!name)      { missingNameRows++; continue }

    // Deduplicate: keep highest popularity
    const popRaw = (row[headers.indexOf('popularity')] ?? '0').trim()
    const pop    = parseInt(popRaw) || 0

    const existing = bestBySpotifyId.get(spotifyId)
    if (!existing || pop > (existing.pop ?? 0)) {
      bestBySpotifyId.set(spotifyId, { row, pop })
    }
  }

  const readDuration = ((Date.now() - startRead) / 1000).toFixed(1)
  const dataRows = totalCsvRows - 1
  const uniqueCount = bestBySpotifyId.size

  console.log(`✅ Phase 1 complete in ${readDuration}s`)
  console.log(`   Total CSV rows       : ${dataRows.toLocaleString()}`)
  console.log(`   Duplicate rows skipped: ${(dataRows - uniqueCount).toLocaleString()}`)
  console.log(`   Invalid rows         : ${invalidRows}`)
  console.log(`   Missing spotify_id   : ${missingIdRows}`)
  console.log(`   Missing name         : ${missingNameRows}`)
  console.log(`   Unique songs to import: ${uniqueCount.toLocaleString()}\n`)

  if (isDryRun) {
    console.log('🧪 DRY RUN — showing sample of 3 records that would be imported:\n')
    let shown = 0
    for (const [sid, { row }] of bestBySpotifyId) {
      const rec = buildSongRecord(row, headers)
      console.log(JSON.stringify({
        spotify_id: rec.spotifyId,
        title: rec.name,
        artist: rec.primaryArtist,
        mood: rec.moodPrimary,
        moods: rec.moods,
        genre: rec.genre,
        popularity: rec.popularity
      }, null, 2))
      if (++shown >= 3) break
    }
    console.log('\n✅ Dry run complete. No database writes were performed.')
    process.exit(0)
  }

  // ─ Phase 2: Bulk Upsert in batches ────────────────────────────────────────
  console.log('💾 Phase 2: Upserting into MongoDB...')
  const startWrite = Date.now()

  let imported    = 0   // upserts: new records
  let updated     = 0   // upserts: existing records updated
  let failed      = 0
  let processed   = 0

  let batch = []
  const entries = Array.from(bestBySpotifyId.entries())

  for (let i = 0; i < entries.length; i++) {
    const [sid, { row }] = entries[i]
    try {
      const rec = buildSongRecord(row, headers)
      batch.push(buildUpsertOp(rec))
    } catch (err) {
      failed++
      continue
    }

    if (batch.length >= BATCH_SIZE || i === entries.length - 1) {
  try {
    const result = await Song.bulkWrite(batch, { ordered: false })
    imported += result.upsertedCount
    updated  += result.modifiedCount
  } catch (bulkErr) {
    console.error('BulkWrite error details:', bulkErr);
    if (bulkErr.result) {
      imported += bulkErr.result.upsertedCount || 0
      updated  += bulkErr.result.modifiedCount || 0
    }
    failed += batch.length - ((bulkErr.result?.upsertedCount || 0) + (bulkErr.result?.modifiedCount || 0))
  }
      processed += batch.length
      batch = []

      if (processed % LOG_PROGRESS_EVERY === 0 || i === entries.length - 1) {
        const pct = ((processed / uniqueCount) * 100).toFixed(1)
        process.stdout.write(`   Progress: ${processed.toLocaleString()} / ${uniqueCount.toLocaleString()} (${pct}%)\r`)
      }
    }
  }

  const writeDuration = ((Date.now() - startWrite) / 1000).toFixed(1)
  console.log(`\n✅ Phase 2 complete in ${writeDuration}s`)

  // ─ Final Report ───────────────────────────────────────────────────────────
  const totalSongs = await Song.countDocuments()
  const spotifyTotal = await Song.countDocuments({ source: 'spotify_csv' })

  console.log(`
╔════════════════════════════════════════════════════════╗
║            📊  IMPORT SUMMARY REPORT                   ║
╚════════════════════════════════════════════════════════╝

  Dataset
  ─────────────────────────────────────────────────────
  CSV file               : ${path.basename(CSV_PATH)}
  Total CSV rows         : ${dataRows.toLocaleString()}
  Unique songs found     : ${uniqueCount.toLocaleString()}

  Import Results
  ─────────────────────────────────────────────────────
  ✅ New records inserted : ${imported.toLocaleString()}
  🔄 Existing records upd.: ${updated.toLocaleString()}
  ❌ Failed records       : ${failed.toLocaleString()}

  Database State
  ─────────────────────────────────────────────────────
  Total songs in DB      : ${totalSongs.toLocaleString()}
  Songs from Spotify CSV : ${spotifyTotal.toLocaleString()}

  Performance
  ─────────────────────────────────────────────────────
  Read + deduplicate     : ${readDuration}s
  Write to MongoDB       : ${writeDuration}s

  Playback Status
  ─────────────────────────────────────────────────────
  ⚠️  All Spotify CSV songs have playback_type='unavailable'.
     This dataset contains chart metadata only — no audio files,
     no preview URLs, and no licensed streaming links.
     Songs appear in search, recommendations, playlists, and
     discovery, but cannot be streamed through this application
     without an authorized audio source.

Run this script again safely — it is fully idempotent.
`)

  await mongoose.disconnect()
}

runImport().catch(err => {
  console.error('\n❌ Import failed with error:', err.message)
  console.error(err.stack)
  mongoose.disconnect().finally(() => process.exit(1))
})
