const MusicProvider = require('./MusicProvider')

class YouTubeProvider extends MusicProvider {
  constructor() {
    super('youtube')
  }

  async search(query) {
    return []
  }

  async getPlaybackDetails(providerSongId) {
    const origin = process.env.FRONTEND_URL || 'http://localhost:3001'
    return {
      playback_type: 'provider_embed',
      url: `https://www.youtube.com/watch?v=${providerSongId}`,
      embed_url: `https://www.youtube.com/embed/${providerSongId}?enablejsapi=1&origin=${encodeURIComponent(origin)}&autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3`,
      preview_url: `https://www.youtube.com/watch?v=${providerSongId}`,
      provider: 'youtube',
      provider_song_id: providerSongId
    }
  }
}

module.exports = YouTubeProvider
