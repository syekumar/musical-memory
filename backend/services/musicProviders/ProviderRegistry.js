const LocalProvider = require('./LocalProvider')
const YouTubeProvider = require('./YouTubeProvider')
const MusicProvider = require('./MusicProvider')

class PreviewProvider extends MusicProvider {
  constructor() {
    super('authorized_provider')
  }

  async search(query) {
    return []
  }

  async getPlaybackDetails(providerSongId) {
    return {
      playback_type: 'preview',
      url: providerSongId || '',
      preview_url: providerSongId || '',
      provider: 'authorized_provider',
      provider_song_id: providerSongId
    }
  }
}

// Instantiate active registry adapters
const providers = {
  local_licensed: new LocalProvider(),
  youtube: new YouTubeProvider(),
  authorized_provider: new PreviewProvider()
}

/**
 * Fetch adapter instance by name mapping
 * @param {string} name 
 * @returns {MusicProvider}
 */
function getProvider(name) {
  const cleanName = name ? name.trim().toLowerCase() : 'authorized_provider'
  return providers[cleanName] || providers.authorized_provider
}

module.exports = {
  getProvider,
  providers
}
