const mongoose = require('mongoose');

async function inspect() {
  await mongoose.connect('mongodb://127.0.0.1:27017/moodmusic_db');
  const Song = require('../models/Song');

  const total = await Song.countDocuments();
  const withYoutubeId = await Song.countDocuments({
    provider_song_id: { $exists: true, $nin: ['', null, 'undefined'] }
  });
  const withoutYoutubeId = await Song.countDocuments({
    $or: [
      { provider_song_id: { $exists: false } },
      { provider_song_id: '' },
      { provider_song_id: null },
      { provider_song_id: 'undefined' }
    ]
  });

  console.log('Total songs:', total);
  console.log('With valid provider_song_id:', withYoutubeId);
  console.log('Without valid provider_song_id:', withoutYoutubeId);

  const sampleMissing = await Song.find({
    $or: [
      { provider_song_id: { $exists: false } },
      { provider_song_id: '' },
      { provider_song_id: null },
      { provider_song_id: 'undefined' }
    ]
  }).limit(10);

  console.log('\nSample songs missing provider_song_id:');
  sampleMissing.forEach(s => {
    console.log(`- "${s.title}" by "${s.artist}" [Mood: ${s.mood}, Lang: ${s.language}, URL: ${s.url}, audio_url: ${s.audio_url}]`);
  });

  process.exit(0);
}

inspect().catch(err => {
  console.error(err);
  process.exit(1);
});
