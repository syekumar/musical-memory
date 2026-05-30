import api from './api'

export const musicService = {
  getSongs: () => api.get('/music/songs'),
  searchSongs: (q) => api.get(`/music/search?q=${q}`),
  getFavorites: () => api.get('/music/favorites'),
  toggleFavorite: (songId) => api.post('/music/favorites/toggle', { songId }),
  getPlaylistsByMood: (mood, weather = '') => api.post('/music/recommend', { mood, weather }),
  logMood: (data) => api.post('/music/moods/log', data),
  getMoodHistory: () => api.get('/music/moods/history'),
}

export const userService = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
}
