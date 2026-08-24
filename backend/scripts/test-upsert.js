// Test upsert a single Song record
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Song = require('../models/Song');

(async () => {
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/moodmusic';
  await mongoose.connect(mongoUri);
  const result = await Song.updateOne(
    { spotify_id: 'test123' },
    { $set: {
        title: 'Test Song',
        artist: 'Test Artist',
        album: 'Test Album',
        spotify_id: 'test123',
        source: 'spotify_csv',
        popularity: 80,
        popularity_score: 80,
        duration: '3:30',
        duration_seconds: 210,
        mood: 'Happy',
        moods: ['Happy'],
        genre: 'Pop',
        language: 'English',
        industry: 'International',
        release_year: 2022,
        releaseYear: 2022,
        release_date: new Date('2022-01-01'),
        explicit_content: false,
        approved: true,
        audio_features: { danceability:0.8, energy:0.9, valence:0.7, acousticness:0.2, instrumentalness:0, speechiness:0.05, liveness:0.1, loudness:-5, tempo:120, key:5, mode:1, time_signature:4 },
        playback_type: 'unavailable',
        url: 'https://open.spotify.com/track/test123',
        source_url: 'https://open.spotify.com/track/test123',
        cover: 'https://picsum.photos/seed/test123/300/300',
        cover_image: 'https://picsum.photos/seed/test123/300/300',
        chart_countries: ['US']
      } },
    { upsert: true }
  );
  console.log('Result:', result);
  await mongoose.disconnect();
})();
