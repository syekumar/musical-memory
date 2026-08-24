const MusicProvider = require('./MusicProvider')

class LocalProvider extends MusicProvider {
  constructor() {
    super('local_licensed')
  }

  async search(query) {
    // Simulated catalog lookup
    return []
  }

  async getPlaybackDetails(providerSongId) {
    return {
      playback_type: 'local_licensed_audio',
      url: `/audio/licensed-${providerSongId}.mp3`,
      preview_url: `/audio/licensed-${providerSongId}-preview.mp3`,
      lyrics_available: false
    }
  }
}

module.exports = LocalProvider
