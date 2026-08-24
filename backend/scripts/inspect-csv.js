const fs = require('fs')
const readline = require('readline')
const path = require('path')

const CSV_PATH = 'C:\\Users\\Sye Kumar\\Downloads\\universal_top_spotify_songs.csv'

async function inspect() {
  console.log('🔍 Starting CSV Streaming Profiler for:', CSV_PATH)
  
  if (!fs.existsSync(CSV_PATH)) {
    console.error('❌ File does not exist at path:', CSV_PATH)
    return
  }

  const fileStream = fs.createReadStream(CSV_PATH)
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  })

  let lineCount = 0
  let headers = []
  
  const sampleRecords = []
  const uniqueSpotifyIds = new Set()
  const uniqueArtists = new Set()
  const uniqueAlbums = new Set()

  let missingSpotifyId = 0
  let missingName = 0
  let missingArtists = 0
  let missingAlbum = 0

  let maxPopularity = -Infinity
  let minPopularity = Infinity
  let avgValence = 0
  let avgEnergy = 0

  // Quick helper to split CSV row respecting quotes
  function parseCsvRow(line) {
    const result = []
    let current = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      if (char === '"' || char === "'") {
        inQuotes = !inQuotes
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }
    result.push(current.trim())
    return result.map(v => v.replace(/^["']|["']$/g, '').trim())
  }

  for await (const line of rl) {
    lineCount++
    if (lineCount === 1) {
      headers = parseCsvRow(line)
      continue
    }

    const values = parseCsvRow(line)
    if (values.length < 2) continue

    const record = {}
    headers.forEach((h, idx) => {
      record[h] = values[idx] || ''
    })

    // Capture first 3 sample records
    if (sampleRecords.length < 3) {
      sampleRecords.push(record)
    }

    const sid = record.spotify_id
    const name = record.name
    const artists = record.artists
    const album = record.album_name

    if (!sid) missingSpotifyId++
    else uniqueSpotifyIds.add(sid)

    if (!name) missingName++
    if (!artists) missingArtists++
    else {
      artists.split(',').forEach(a => uniqueArtists.add(a.trim()))
    }
    if (!album) missingAlbum++
    else uniqueAlbums.add(album)

    const pop = parseInt(record.popularity)
    if (!isNaN(pop)) {
      if (pop > maxPopularity) maxPopularity = pop
      if (pop < minPopularity) minPopularity = pop
    }

    const val = parseFloat(record.valence)
    if (!isNaN(val)) avgValence += val
    const en = parseFloat(record.energy)
    if (!isNaN(en)) avgEnergy += en
  }

  const dataRowsCount = lineCount - 1
  avgValence = dataRowsCount > 0 ? (avgValence / dataRowsCount) : 0
  avgEnergy = dataRowsCount > 0 ? (avgEnergy / dataRowsCount) : 0

  console.log('\n📊 CSV DATA PROFILE SUMMARY:')
  console.log('----------------------------')
  console.log('Columns found:', headers.join(', '))
  console.log('Total number of rows (including header):', lineCount)
  console.log('Total number of data records:', dataRowsCount)
  console.log('Unique Spotify Song IDs:', uniqueSpotifyIds.size)
  console.log('Duplicate Song records (by Spotify ID):', dataRowsCount - uniqueSpotifyIds.size)
  console.log('Unique Artists:', uniqueArtists.size)
  console.log('Unique Albums:', uniqueAlbums.size)
  console.log('Missing Values counts:')
  console.log(` - spotify_id: ${missingSpotifyId}`)
  console.log(` - name: ${missingName}`)
  console.log(` - artists: ${missingArtists}`)
  console.log(` - album_name: ${missingAlbum}`)
  console.log('Popularity ranges:', `Min: ${minPopularity}, Max: ${maxPopularity}`)
  console.log('Average valence:', avgValence.toFixed(3))
  console.log('Average energy:', avgEnergy.toFixed(3))
  console.log('\nFirst 3 Sample Records:')
  console.log(JSON.stringify(sampleRecords, null, 2))
}

inspect().catch(console.error)
