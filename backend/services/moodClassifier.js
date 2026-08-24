/**
 * MoodMusic AI — Configurable Mood Classifier Service
 *
 * Classifies songs into mood categories using Spotify audio features.
 * All thresholds are constants and can be tuned without changing logic.
 *
 * Returns: { primary: String, moods: String[] }
 *
 * Source: Based on Spotify's own audio feature documentation:
 *   https://developer.spotify.com/documentation/web-api/reference/get-audio-features
 */

// ─── Configurable Thresholds ────────────────────────────────────────────────
const THRESHOLDS = {
  // Valence: musical positiveness (0.0 = negative, 1.0 = positive)
  HIGH_VALENCE:       0.60,
  LOW_VALENCE:        0.35,
  MID_VALENCE_LOW:    0.40,
  MID_VALENCE_HIGH:   0.65,

  // Energy: perceptual measure of intensity/activity (0.0 = calm, 1.0 = loud/fast)
  HIGH_ENERGY:        0.70,
  MID_ENERGY_LOW:     0.35,
  MID_ENERGY_HIGH:    0.65,
  LOW_ENERGY:         0.40,

  // Danceability: how suitable for dancing (0.0 = least, 1.0 = most)
  HIGH_DANCE:         0.70,

  // Acousticness: confidence measure of whether the track is acoustic (0.0–1.0)
  HIGH_ACOUSTIC:      0.55,
}

/**
 * Classify a song's mood(s) from Spotify audio features.
 *
 * @param {Object} af - Audio features object from Spotify/CSV
 * @param {number} [af.valence]         - Musical positiveness (0.0–1.0)
 * @param {number} [af.energy]          - Intensity/activity (0.0–1.0)
 * @param {number} [af.danceability]    - Dance suitability (0.0–1.0)
 * @param {number} [af.acousticness]    - Acoustic confidence (0.0–1.0)
 * @param {number} [af.speechiness]     - Spoken word presence (0.0–1.0)
 * @param {number} [af.instrumentalness]- Instrumentalness (0.0–1.0)
 * @returns {{ primary: string, moods: string[] }}
 */
function classifyMood(af = {}) {
  const v  = af.valence         ?? null
  const e  = af.energy          ?? null
  const d  = af.danceability    ?? null
  const ac = af.acousticness    ?? null

  // If we have no usable audio features, return Neutral
  if (v === null && e === null) {
    return { primary: 'Neutral', moods: ['Neutral'] }
  }

  const T = THRESHOLDS
  const assignedMoods = new Set()

  // ─── Rule 1: Happy / Energetic ──────────────────────────────────────────
  // High positiveness + high intensity
  if (v !== null && e !== null && v >= T.HIGH_VALENCE && e >= T.HIGH_ENERGY) {
    assignedMoods.add('Happy')
    assignedMoods.add('Energetic')
  }

  // ─── Rule 2: Party ───────────────────────────────────────────────────────
  // High energy + high danceability (regardless of valence)
  if (e !== null && d !== null && e >= T.HIGH_ENERGY && d >= T.HIGH_DANCE) {
    assignedMoods.add('Party')
    assignedMoods.add('Energetic')
  }

  // ─── Rule 3: Happy / Upbeat Dance ────────────────────────────────────────
  // High positiveness + highly danceable
  if (v !== null && d !== null && v >= T.HIGH_VALENCE && d >= T.HIGH_DANCE) {
    assignedMoods.add('Happy')
  }

  // ─── Rule 4: Sad / Melancholic ───────────────────────────────────────────
  // Low positiveness + low energy
  if (v !== null && e !== null && v <= T.LOW_VALENCE && e <= T.LOW_ENERGY) {
    assignedMoods.add('Sad')
    assignedMoods.add('Calm')
  }

  // ─── Rule 5: Relaxed / Peaceful ──────────────────────────────────────────
  // Low energy + acoustic dominant
  if (e !== null && ac !== null && e <= T.LOW_ENERGY && ac >= T.HIGH_ACOUSTIC) {
    assignedMoods.add('Relaxed')
    assignedMoods.add('Peaceful')
  }

  // ─── Rule 6: Angry / Dark ────────────────────────────────────────────────
  // Low positiveness + high intensity (dark/aggressive)
  if (v !== null && e !== null && v <= T.MID_VALENCE_LOW && e >= T.HIGH_ENERGY) {
    assignedMoods.add('Angry')
  }

  // ─── Rule 7: Chill / Neutral ─────────────────────────────────────────────
  // Moderate energy + moderate to positive valence
  if (
    v !== null && e !== null &&
    v >= T.MID_VALENCE_HIGH &&
    e >= T.MID_ENERGY_LOW &&
    e <= T.MID_ENERGY_HIGH
  ) {
    assignedMoods.add('Chill')
  }

  // ─── Default Fallback ────────────────────────────────────────────────────
  if (assignedMoods.size === 0) {
    assignedMoods.add('Neutral')
  }

  const moodsArr = Array.from(assignedMoods)
  return {
    primary: moodsArr[0],
    moods: moodsArr
  }
}

// ─── Exports ─────────────────────────────────────────────────────────────────
module.exports = { classifyMood, THRESHOLDS }
