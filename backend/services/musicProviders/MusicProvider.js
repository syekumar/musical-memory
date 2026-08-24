class MusicProvider {
  constructor(name) {
    this.name = name
  }

  /**
   * Search songs from the external provider's catalog
   * @param {string} query 
   * @returns {Promise<Array>} List of matched tracks in a common format
   */
  async search(query) {
    throw new Error(`search() not implemented for provider: ${this.name}`)
  }

  /**
   * Resolve playback details for a specific track
   * @param {string} providerSongId 
   * @returns {Promise<Object>} Playback URL, embed links, metadata, and format details
   */
  async getPlaybackDetails(providerSongId) {
    throw new Error(`getPlaybackDetails() not implemented for provider: ${this.name}`)
  }
}

module.exports = MusicProvider
